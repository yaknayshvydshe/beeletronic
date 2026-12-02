import { randomUUID } from 'node:crypto'
import { readFile, rm } from 'node:fs/promises'
import { basename } from 'node:path'
import { sql } from './db'
import { env } from './env'
import { composeStoryboardSheet, cropSquareVideo } from './compose'
import { flow } from './flow'
import { generateStoryboard, geminiImage } from './gemini'
import { klingAvailable, klingGenerateVideo } from './kling'
import {
  absolutePath,
  keyForJobFile,
  keyForOutput,
  keyForUpload,
  loadBuffer,
  saveBuffer,
  sha256,
  guessMime,
} from './storage'
import type {
  AssetRow,
  Brief,
  FrameRow,
  JobRow,
} from './types'

const ADMIN = env.adminUserId
const STORYBOARD_CREDITS = 13
const VIDEO_CREDITS = 8

const rows = <T>(value: T[]): T[] => value

export const getJob = async (id: string): Promise<JobRow | null> => {
  const result = await sql<JobRow[]>`select * from jobs where id = ${id}`
  return result[0] ?? null
}

export const getFrames = async (jobId: string): Promise<FrameRow[]> => {
  const result = await sql<FrameRow[]>`
    select * from job_frames where job_id = ${jobId} order by idx
  `
  return rows(result)
}

export const getAsset = async (id: string): Promise<AssetRow | null> => {
  const result = await sql<AssetRow[]>`select * from assets where id = ${id}`
  return result[0] ?? null
}

export const listJobAssets = async (jobId: string): Promise<AssetRow[]> => {
  const result = await sql<AssetRow[]>`
    select * from assets where job_id = ${jobId} order by created_at
  `
  return rows(result)
}

const createAsset = async (params: {
  userId: string
  jobId?: string
  kind: string
  key: string
  bytes: Buffer
  mime: string
  width?: number
  height?: number
  durationS?: number
  meta?: Record<string, unknown>
}): Promise<AssetRow> => {
  const result = await sql<AssetRow[]>`
    insert into assets (user_id, job_id, kind, storage_key, width, height, duration_s, sha256, bytes, meta)
    values (
      ${params.userId}, ${params.jobId ?? null}, ${params.kind}, ${params.key},
      ${params.width ?? null}, ${params.height ?? null}, ${params.durationS ?? null},
      ${sha256(params.bytes)}, ${params.bytes.length},
      ${sql.json(params.meta ?? {})}
    )
    returning *
  `
  const asset = result[0]
  if (!asset) throw new Error('asset não criado')
  return asset
}

export const saveUpload = async (params: {
  bytes: Buffer
  mime: string
  role: 'product' | 'person'
  consent: boolean
  originalName: string
}): Promise<AssetRow> => {
  const id = randomUUID()
  const key = keyForUpload(id, params.mime)
  await saveBuffer(key, params.bytes)
  return createAsset({
    userId: ADMIN,
    kind: 'source_photo',
    key,
    bytes: params.bytes,
    mime: params.mime,
    meta: {
      role: params.role,
      consent: params.consent,
      originalName: basename(params.originalName),
    },
  })
}

const setStatus = async (jobId: string, status: string): Promise<void> => {
  await sql`update jobs set status = ${status} where id = ${jobId}`
}

const logAttempt = async (params: {
  jobId: string
  frameId?: string
  capability: string
  providerId: string
  attempt: number
  state: 'queued' | 'running' | 'ok' | 'failed' | 'timeout' | 'breaker'
  httpStatus?: number
  latencyMs?: number
  costMicroUsd?: number
  error?: string
}): Promise<void> => {
  await sql`
    insert into provider_attempts
      (job_id, frame_id, capability, provider_id, attempt, state, http_status, latency_ms, cost_micro_usd, error)
    values (
      ${params.jobId}, ${params.frameId ?? null}, ${params.capability}, ${params.providerId},
      ${params.attempt}, ${params.state}, ${params.httpStatus ?? null},
      ${params.latencyMs ?? null}, ${params.costMicroUsd ?? null}, ${params.error ?? null}
    )
  `
}

const failJob = async (
  job: JobRow,
  code: string,
  reservedCredits: number,
  key: string,
): Promise<void> => {
  await setStatus(job.id, 'failed')
  await sql`update jobs set error_code = ${code} where id = ${job.id}`
  await sql`select fn_release(${job.user_id}, ${job.id}, ${reservedCredits}, ${key}, ${code})`
}

const providerFor = async (
  capability: string,
  tier = 'studio',
  quality = 'draft',
): Promise<string> => {
  const result = await sql<{ fn_next_provider: string | null }[]>`
    select fn_next_provider(${capability}::capability, ${tier}::tier, ${quality}::quality_profile)
  `
  const provider = result[0]?.fn_next_provider
  if (!provider) throw new Error(`sem provedor para ${capability}`)
  return provider
}

export const createStoryboardJob = async (params: {
  product: AssetRow
  person?: AssetRow
  brief: Brief
  consent: boolean
}): Promise<JobRow> => {
  const jobResult = await sql<JobRow[]>`
    insert into jobs (user_id, status, source_asset_id, person_asset_id, brief, quality, budget_micro_usd)
    values (
      ${ADMIN}, 'created', ${params.product.id}, ${params.person?.id ?? null},
      ${sql.json(params.brief)}, 'draft', 5000000
    )
    returning *
  `
  const job = jobResult[0]
  if (!job) throw new Error('job não criado')

  await sql`update assets set job_id = ${job.id} where id in (${params.product.id})`
  if (params.person) {
    await sql`update assets set job_id = ${job.id} where id = ${params.person.id}`
  }

  await sql`
    select fn_reserve(
      ${ADMIN}, ${job.id}, ${STORYBOARD_CREDITS},
      ${`job:${job.id}:storyboard`}
    )
  `
  await setStatus(job.id, 'analyzing')
  void runStoryboard(job.id).catch(() => undefined)
  return { ...job, status: 'analyzing' }
}

const runStoryboard = async (jobId: string): Promise<void> => {
  const job = await getJob(jobId)
  if (!job) return

  try {
    const product = await getAsset(job.source_asset_id)
    const person = job.person_asset_id ? await getAsset(job.person_asset_id) : null
    if (!product) throw new Error('foto de produto ausente')

    const productBytes = await loadBuffer(product.storage_key)
    const personBytes = person ? await loadBuffer(person.storage_key) : undefined

    const storyboard = await generateStoryboard({
      product: { bytes: productBytes, mime: guessMime(product.storage_key) },
      person: person && personBytes
        ? { bytes: personBytes, mime: guessMime(person.storage_key) }
        : undefined,
      brief: job.brief,
    })

    await sql`update jobs set analysis = ${sql.json(storyboard.analysis)} where id = ${job.id}`
    const imageProvider = await providerFor('frame_image', 'studio', job.quality)

    const frameRows: FrameRow[] = []
    for (const frame of storyboard.frames) {
      const inserted = await sql<FrameRow[]>`
        insert into job_frames
          (job_id, idx, kind, descricao, camera, movimento, luz, prompt_imagem,
           prompt_video, duration_s, provider_id, credits, approved, is_keyframe)
        values (
          ${job.id}, ${frame.idx}, ${frame.kind}, ${frame.descricao}, ${frame.camera},
          ${frame.movimento}, ${frame.luz}, ${frame.prompt_imagem}, ${frame.prompt_video},
          ${frame.duration_s}, ${imageProvider}, 1, false, ${frame.keyframe}
        )
        returning *
      `
      const row = inserted[0]
      if (row) frameRows.push(row)
    }

    const productRef = {
      bytes: productBytes,
      mime: guessMime(product.storage_key),
    }
    const personRef = person && personBytes
      ? { bytes: personBytes, mime: guessMime(person.storage_key) }
      : undefined

    const persistFrameImage = async (
      frame: FrameRow,
      bytes: Buffer,
      mime: string,
      costMicroUsd: number,
    ): Promise<void> => {
      const key = keyForJobFile(
        job.id,
        `frame-${String(frame.idx).padStart(2, '0')}`,
        mime,
      )
      await saveBuffer(key, bytes)
      const asset = await createAsset({
        userId: job.user_id,
        jobId: job.id,
        kind: 'frame_image',
        key,
        bytes,
        mime,
        meta: { idx: frame.idx, keyframe: frame.is_keyframe },
      })
      await sql`
        update job_frames set image_asset_id = ${asset.id}, render_status = 'done'
        where id = ${frame.id}
      `
      await logAttempt({
        jobId: job.id,
        frameId: frame.id,
        capability: 'frame_image',
        providerId: frame.provider_id,
        attempt: 1,
        state: 'ok',
        costMicroUsd,
      })
    }

    if (imageProvider === 'flow-images') {
      const project = `${env.flowProjectPrefix}-${job.id.slice(0, 8)}-frames`
      const generated = await flow.generateImages({
        project,
        prompts: frameRows.map(
          (frame) =>
            `Cinematic storyboard panel ${frame.idx} for a product commercial. Keep the product exact and, when a person is provided, keep the same face, hair, glasses, clothes and body proportions. No text, no watermark. ${frame.prompt_imagem}`,
        ),
        aspect: (job.brief.formato ?? '9:16') === '1:1' ? '1:1' : '9:16',
        referenceImages: [
          absolutePath(product.storage_key),
          ...(person ? [absolutePath(person.storage_key)] : []),
        ],
      })

      for (const [index, file] of generated.files.entries()) {
        const frame = frameRows[index]
        if (!frame) continue
        const bytes = await readFile(file)
        await persistFrameImage(frame, bytes, guessMime(file), 0)
      }
    } else {
      const results: Array<{ frame: FrameRow; bytes: Buffer; mime: string }> = []
      for (let index = 0; index < frameRows.length; index += 2) {
        const batch = frameRows.slice(index, index + 2)
        const generated = await Promise.all(
          batch.map(async (frame) => {
            const image = await geminiImage({
              prompt: [
                'Create one cinematic storyboard panel for a product commercial.',
                'Keep the product exact and, when a person is provided, keep the same face, hair, glasses, clothes and body proportions.',
                'No text, no watermark, no extra products, no deformed hands.',
                `Panel ${frame.idx}: ${frame.prompt_imagem}`,
              ].join(' '),
              images: [productRef, ...(personRef ? [personRef] : [])],
              aspect: (job.brief.formato ?? '9:16') as '9:16' | '1:1' | '16:9',
            })
            return { frame, bytes: image.data, mime: image.mime }
          }),
        )
        results.push(...generated)
      }

      for (const result of results) {
        await persistFrameImage(result.frame, result.bytes, result.mime, 40000)
      }
    }

    await setStatus(job.id, 'storyboard_ready')
    await sql`select fn_settle(${job.user_id}, ${job.id}, ${STORYBOARD_CREDITS})`
  } catch (error) {
    const code = error instanceof Error ? error.message : 'storyboard_failed'
    await failJob(job, code.slice(0, 300), STORYBOARD_CREDITS, `job:${job.id}:storyboard:fail`)
  }
}

export const approveFrames = async (params: {
  jobId: string
  approved: string[]
  keyframes: string[]
}): Promise<void> => {
  if (params.keyframes.length !== 5) {
    throw new Error('selecione exatamente 5 keyframes')
  }
  const job = await getJob(params.jobId)
  if (!job) throw new Error('job não encontrado')
  if (job.status !== 'storyboard_ready') {
    throw new Error(`job está em ${job.status}`)
  }

  await sql`
    update job_frames
    set approved = (id = any(${params.approved}::uuid[])),
        is_keyframe = (id = any(${params.keyframes}::uuid[]))
    where job_id = ${params.jobId}
  `
}

export const renderJob = async (jobId: string): Promise<JobRow> => {
  const job = await getJob(jobId)
  if (!job) throw new Error('job não encontrado')
  if (job.status !== 'storyboard_ready') {
    throw new Error(`job está em ${job.status}`)
  }

  const frames = await getFrames(jobId)
  const keyframes = frames.filter((frame) => frame.is_keyframe)
  if (keyframes.length !== 5) throw new Error('5 keyframes não aprovados')
  if (frames.some((frame) => !frame.image_asset_id)) {
    throw new Error('storyboard ainda sem imagens')
  }

  await sql`
    select fn_reserve(
      ${job.user_id}, ${job.id}, ${VIDEO_CREDITS},
      ${`job:${job.id}:video`}
    )
  `
  await setStatus(job.id, 'rendering')
  void runRender(job.id).catch(() => undefined)
  return { ...job, status: 'rendering' }
}

const flowPrompt = (job: JobRow, frames: FrameRow[]): string => {
  const product = job.analysis?.produto ?? 'the product'
  const shotList = frames
    .map((frame) => `${frame.idx}. ${frame.prompt_video}`)
    .join(' ')
  return [
    `Create a premium 8-second vertical commercial for ${product}.`,
    'Use the attached 10-panel storyboard as the exact shot list.',
    'Keep the same product and the same person from the storyboard in every shot.',
    'Cinematic lighting, fast cuts, product hero shot at the end.',
    'No on-screen text, no subtitles, no watermark.',
    shotList,
  ].join(' ').slice(0, 2500)
}

const runRender = async (jobId: string): Promise<void> => {
  const job = await getJob(jobId)
  if (!job) return

  try {
    const frames = await getFrames(jobId)
    const images = await Promise.all(
      frames.map(async (frame) => {
        const asset = frame.image_asset_id ? await getAsset(frame.image_asset_id) : null
        if (!asset) throw new Error(`frame ${frame.idx} sem imagem`)
        return {
          idx: frame.idx,
          kind: frame.kind,
          bytes: await loadBuffer(asset.storage_key),
        }
      }),
    )

    const sheet = await composeStoryboardSheet(
      images,
      (job.brief.formato ?? '9:16') === '1:1' ? '1:1' : '9:16',
    )
    const sheetKey = keyForJobFile(job.id, 'storyboard-sheet', 'image/png')
    await saveBuffer(sheetKey, sheet)
    const sheetAsset = await createAsset({
      userId: job.user_id,
      jobId: job.id,
      kind: 'storyboard_sheet',
      key: sheetKey,
      bytes: sheet,
      mime: 'image/png',
    })
    await sql`update jobs set storyboard_sheet_asset_id = ${sheetAsset.id} where id = ${job.id}`

    const project = `${env.flowProjectPrefix}-${job.id.slice(0, 8)}`
    const prompt = flowPrompt(job, frames)
    let clip: Buffer | null = null
    let provider = 'flow-omni'

    try {
      const generated = await flow.generateClip({
        project,
        prompt,
        aspect: '9:16',
        referenceImages: [absolutePath(sheetKey)],
        duration: env.flowDuration,
        maxCredits: job.quality === 'draft' ? 10 : env.flowMaxCredits,
        resolution: job.quality === 'draft' ? '360p' : '720p',
      })
      clip = await loadBuffer(
        generated.file.startsWith(env.storageDir)
          ? generated.file.slice(env.storageDir.length + 1)
          : generated.file,
      ).catch(async () => {
        const { readFile } = await import('node:fs/promises')
        return readFile(generated.file)
      })
      await logAttempt({
        jobId: job.id,
        capability: 'video',
        providerId: 'flow-omni',
        attempt: 1,
        state: 'ok',
      })
    } catch (flowError) {
      await logAttempt({
        jobId: job.id,
        capability: 'video',
        providerId: 'flow-omni',
        attempt: 1,
        state: 'failed',
        error: flowError instanceof Error ? flowError.message : 'flow_failed',
      })
      if (!klingAvailable()) throw flowError
      provider = 'kling-video'
      const first = images[0]
      if (!first) throw new Error('sem keyframe para Kling')
      const generated = await klingGenerateVideo({
        image: first.bytes,
        prompt,
        duration: 8,
        aspect: '9:16',
      })
      clip = generated.bytes
      await logAttempt({
        jobId: job.id,
        capability: 'video',
        providerId: 'kling-video',
        attempt: 1,
        state: 'ok',
      })
    }

    if (!clip) throw new Error('vídeo não gerado')

    const masterKey = keyForOutput(job.id, 'master', 'video/mp4')
    await saveBuffer(masterKey, clip)
    const masterAsset = await createAsset({
      userId: job.user_id,
      jobId: job.id,
      kind: 'final_cut',
      key: masterKey,
      bytes: clip,
      mime: 'video/mp4',
      meta: { format: '9:16', provider },
    })
    await sql`update jobs set final_video_asset_id = ${masterAsset.id} where id = ${job.id}`
    await setStatus(job.id, 'assembling')

    const squarePath = absolutePath(keyForOutput(job.id, 'square', 'video/mp4'))
    await cropSquareVideo(absolutePath(masterKey), squarePath)
    const { readFile } = await import('node:fs/promises')
    const square = await readFile(squarePath)
    const squareKey = keyForOutput(job.id, 'square', 'video/mp4')
    const squareAsset = await createAsset({
      userId: job.user_id,
      jobId: job.id,
      kind: 'final_cut',
      key: squareKey,
      bytes: square,
      mime: 'video/mp4',
      meta: { format: '1:1', provider },
    })
    await sql`update jobs set final_square_asset_id = ${squareAsset.id} where id = ${job.id}`

    await setStatus(job.id, 'done')
    await sql`select fn_settle(${job.user_id}, ${job.id}, ${VIDEO_CREDITS})`
  } catch (error) {
    const code = error instanceof Error ? error.message : 'render_failed'
    await failJob(job, code.slice(0, 300), VIDEO_CREDITS, `job:${job.id}:video:fail`)
  }
}

export const cancelJob = async (jobId: string): Promise<void> => {
  const job = await getJob(jobId)
  if (!job) throw new Error('job não encontrado')
  if (['done', 'failed', 'cancelled', 'expired'].includes(job.status)) return
  await setStatus(job.id, 'cancelled')
  if (job.reserved_credits > 0) {
    await sql`select fn_release(${job.user_id}, ${job.id}, ${job.reserved_credits}, ${`job:${job.id}:cancel`}, 'cancelled')`
  }
}

export const cleanupJobFiles = async (jobId: string): Promise<void> => {
  await rm(absolutePath(`jobs/${jobId}`), { recursive: true, force: true })
  await rm(absolutePath(`output/${jobId}`), { recursive: true, force: true })
}
