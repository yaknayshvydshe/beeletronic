import { Hono } from 'hono'
import { cors } from 'hono/cors'
import sharp from 'sharp'
import { env } from './env'
import { sql } from './db'
import {
  approveFrames,
  cancelJob,
  createStoryboardJob,
  getAsset,
  getFrames,
  getJob,
  listJobAssets,
  renderJob,
  saveUpload,
} from './services'
import { guessMime, ensureStorage, loadBuffer } from './storage'
import type { AssetRow, Brief, FrameRow, JobRow } from './types'

const app = new Hono()

const allowedOrigins = new Set(env.allowedOrigins)
const isVercelPreview = (origin: string): boolean =>
  /^https:\/\/beeletronic-[a-z0-9-]+\.vercel\.app$/.test(origin)

app.use('*', cors({
  origin: (origin) => {
    if (!origin) return origin
    if (allowedOrigins.has(origin) || isVercelPreview(origin)) return origin
    return undefined
  },
  allowHeaders: ['content-type', 'x-admin-token', 'authorization'],
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
}))

const tokenFrom = (c: {
  req: { header: (name: string) => string | undefined; query: (name: string) => string | undefined }
}): string | null => {
  const header = c.req.header('x-admin-token')
  if (header) return header
  const query = c.req.query('token')
  if (query) return query
  const authorization = c.req.header('authorization')
  if (authorization?.startsWith('Bearer ')) return authorization.slice(7)
  return null
}

app.get('/health', (c) => c.json({ ok: true, service: 'beeletronic-media' }))

app.use('/api/v1/*', async (c, next) => {
  if (tokenFrom(c) !== env.adminToken) {
    return c.json({ error: 'unauthorized' }, 401)
  }
  await next()
})

const originOf = (c: { req: { url: string } }): string => {
  try {
    return new URL(c.req.url).origin
  } catch {
    return ''
  }
}

const mediaUrl = (c: { req: { url: string } }, assetId: string): string =>
  `${originOf(c)}/api/v1/media/${assetId}?token=${encodeURIComponent(env.adminToken)}`

const serializeJob = (
  c: { req: { url: string } },
  job: JobRow,
  frames: FrameRow[],
  assets: AssetRow[],
) => ({
  ...job,
  frames: frames.map((frame) => ({
    ...frame,
    imageUrl: frame.image_asset_id ? mediaUrl(c, frame.image_asset_id) : null,
  })),
  assets: assets.map((asset) => ({
    ...asset,
    url: mediaUrl(c, asset.id),
  })),
  videoUrl: job.final_video_asset_id ? mediaUrl(c, job.final_video_asset_id) : null,
  squareUrl: job.final_square_asset_id ? mediaUrl(c, job.final_square_asset_id) : null,
})

app.get('/api/v1/providers', async (c) => {
  const providers = await sql`
    select * from provider_catalog order by capability, quality_rank desc, id
  `
  return c.json({ providers })
})

app.get('/api/v1/account', async (c) => {
  const account = await sql`
    select * from v_account where id = ${env.adminUserId}
  `
  return c.json({ account: account[0] ?? null })
})

app.get('/api/v1/jobs', async (c) => {
  const jobs = await sql<JobRow[]>`
    select * from jobs where user_id = ${env.adminUserId}
    order by created_at desc limit 20
  `
  return c.json({ jobs })
})

app.post('/api/v1/assets', async (c) => {
  const body = await c.req.parseBody()
  const file = body.file
  if (!(file instanceof File)) {
    return c.json({ error: 'file obrigatório' }, 422)
  }
  if (file.size > env.maxUploadBytes) {
    return c.json({ error: 'ASSET_TOO_LARGE', max: env.maxUploadBytes }, 413)
  }
  const mime = file.type || 'application/octet-stream'
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
    return c.json({ error: 'formato não aceito' }, 415)
  }
  const role = body.role === 'person' ? 'person' : 'product'
  const consent = String(body.consent ?? '') === 'true'
  if (role === 'person' && !consent) {
    return c.json({ error: 'CONSENT_REQUIRED' }, 422)
  }

  const bytes = Buffer.from(await file.arrayBuffer())
  const asset = await saveUpload({
    bytes,
    mime,
    role,
    consent,
    originalName: file.name,
  })

  const meta = await sharp(bytes).metadata()
  await sql`
    update assets set width = ${meta.width ?? null}, height = ${meta.height ?? null}
    where id = ${asset.id}
  `

  return c.json({ asset: { ...asset, width: meta.width, height: meta.height } }, 201)
})

app.post('/api/v1/storyboards', async (c) => {
  const body = (await c.req.json()) as {
    productAssetId?: string
    personAssetId?: string
    consent?: boolean
    brief?: Brief
  }
  if (!body.productAssetId) {
    return c.json({ error: 'productAssetId obrigatório' }, 422)
  }
  const product = await getAsset(body.productAssetId)
  if (!product) return c.json({ error: 'produto não encontrado' }, 404)
  const person = body.personAssetId ? await getAsset(body.personAssetId) : null
  if (body.personAssetId && !person) return c.json({ error: 'pessoa não encontrada' }, 404)
  if (person && !body.consent) return c.json({ error: 'CONSENT_REQUIRED' }, 422)

  try {
    const job = await createStoryboardJob({
      product,
      person: person ?? undefined,
      brief: body.brief ?? {},
      consent: body.consent ?? false,
    })
    return c.json({ jobId: job.id, status: job.status }, 202)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'storyboard_failed'
    return c.json({ error: message }, message.includes('INSUFFICIENT') ? 402 : 400)
  }
})

app.get('/api/v1/jobs/:id', async (c) => {
  const job = await getJob(c.req.param('id'))
  if (!job) return c.json({ error: 'job não encontrado' }, 404)
  const frames = await getFrames(job.id)
  const assets = await listJobAssets(job.id)
  return c.json(serializeJob(c, job, frames, assets))
})

app.patch('/api/v1/jobs/:id/frames', async (c) => {
  const body = (await c.req.json()) as {
    approved?: string[]
    keyframes?: string[]
  }
  try {
    await approveFrames({
      jobId: c.req.param('id'),
      approved: body.approved ?? [],
      keyframes: body.keyframes ?? [],
    })
    return c.json({ ok: true })
  } catch (error) {
    return c.json(
      { error: error instanceof Error ? error.message : 'approve_failed' },
      422,
    )
  }
})

app.post('/api/v1/jobs/:id/render', async (c) => {
  try {
    const job = await renderJob(c.req.param('id'))
    return c.json({ jobId: job.id, status: job.status }, 202)
  } catch (error) {
    return c.json(
      { error: error instanceof Error ? error.message : 'render_failed' },
      422,
    )
  }
})

app.post('/api/v1/jobs/:id/cancel', async (c) => {
  try {
    await cancelJob(c.req.param('id'))
    return c.json({ ok: true })
  } catch (error) {
    return c.json(
      { error: error instanceof Error ? error.message : 'cancel_failed' },
      422,
    )
  }
})

const serveAsset = async (
  c: { req: { query: (name: string) => string | undefined; header: (name: string) => string | undefined } },
  id: string,
): Promise<Response> => {
  if (tokenFrom(c as never) !== env.adminToken) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }
  const asset = await getAsset(id)
  if (!asset) return Response.json({ error: 'asset não encontrado' }, { status: 404 })
  const bytes = await loadBuffer(asset.storage_key)
  return new Response(new Uint8Array(bytes), {
    headers: {
      'content-type': guessMime(asset.storage_key),
      'content-length': String(bytes.length),
      'cache-control': 'private, max-age=60',
      'accept-ranges': 'bytes',
    },
  })
}

app.get('/api/v1/media/:id', async (c) => serveAsset(c, c.req.param('id')))
app.get('/media/:id', async (c) => serveAsset(c, c.req.param('id')))

await ensureStorage()

const port = env.port
console.log(`[beeletronic] media API on http://127.0.0.1:${port}`)

export default {
  port,
  fetch: app.fetch,
}
