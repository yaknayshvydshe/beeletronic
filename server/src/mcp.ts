import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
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
} from './services'
import type { Brief } from './types'

const server = new McpServer({
  name: 'beeletronic-media',
  version: '0.1.0',
})

const reply = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
})

server.registerTool(
  'create_storyboard',
  {
    title: 'Create a storyboard job',
    description:
      'Create a 10-panel storyboard from a product photo and an optional person photo. Returns a job id; poll get_job until storyboard_ready.',
    inputSchema: {
      productAssetId: z.string().uuid(),
      personAssetId: z.string().uuid().optional(),
      consent: z.boolean().default(false),
      brief: z.record(z.string(), z.unknown()).optional(),
    },
  },
  async ({ productAssetId, personAssetId, consent, brief }) => {
    const product = await getAsset(productAssetId)
    if (!product) throw new Error('product asset not found')
    const person = personAssetId ? await getAsset(personAssetId) : null
    if (personAssetId && !person) throw new Error('person asset not found')
    const job = await createStoryboardJob({
      product,
      person: person ?? undefined,
      brief: (brief ?? {}) as Brief,
      consent,
    })
    return reply({ jobId: job.id, status: job.status })
  },
)

server.registerTool(
  'get_job',
  {
    title: 'Get a job',
    description: 'Return the job, its 10 frames and its assets.',
    inputSchema: { jobId: z.string().uuid() },
  },
  async ({ jobId }) => {
    const job = await getJob(jobId)
    if (!job) throw new Error('job not found')
    return reply({
      job,
      frames: await getFrames(jobId),
      assets: await listJobAssets(jobId),
    })
  },
)

server.registerTool(
  'approve_storyboard',
  {
    title: 'Approve storyboard frames',
    description: 'Approve frames and choose exactly 5 keyframes before rendering.',
    inputSchema: {
      jobId: z.string().uuid(),
      approved: z.array(z.string().uuid()).min(1),
      keyframes: z.array(z.string().uuid()).length(5),
    },
  },
  async ({ jobId, approved, keyframes }) => {
    await approveFrames({ jobId, approved, keyframes })
    return reply({ ok: true })
  },
)

server.registerTool(
  'render_job',
  {
    title: 'Render approved storyboard',
    description:
      'Compose the storyboard sheet and render one 8s vertical clip in Flow, plus a 1:1 crop.',
    inputSchema: { jobId: z.string().uuid() },
  },
  async ({ jobId }) => {
    const job = await renderJob(jobId)
    return reply({ jobId: job.id, status: job.status })
  },
)

server.registerTool(
  'cancel_job',
  {
    title: 'Cancel a job',
    description: 'Cancel a job and release reserved credits.',
    inputSchema: { jobId: z.string().uuid() },
  },
  async ({ jobId }) => {
    await cancelJob(jobId)
    return reply({ ok: true })
  },
)

server.registerTool(
  'list_assets',
  {
    title: 'List assets',
    description: 'List assets of a job, or the latest assets for the local admin.',
    inputSchema: { jobId: z.string().uuid().optional() },
  },
  async ({ jobId }) => {
    if (jobId) return reply({ assets: await listJobAssets(jobId) })
    const assets = await sql`
      select * from assets where user_id = ${env.adminUserId}
      order by created_at desc limit 50
    `
    return reply({ assets })
  },
)

server.registerTool(
  'get_account',
  {
    title: 'Get account',
    description: 'Return the local admin credit balance and plan limits.',
    inputSchema: {},
  },
  async () => {
    const account = await sql`
      select * from v_account where id = ${env.adminUserId}
    `
    return reply({ account: account[0] ?? null })
  },
)

server.registerTool(
  'list_providers',
  {
    title: 'List providers',
    description: 'Return the provider catalog and routing policy.',
    inputSchema: {},
  },
  async () => {
    const providers = await sql`select * from provider_catalog order by capability, quality_rank desc`
    const routing = await sql`select * from routing_policy order by capability, tier, rank`
    return reply({ providers, routing })
  },
)

await server.connect(new StdioServerTransport())
