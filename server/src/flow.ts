import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { env } from './env'

type Json = Record<string, unknown>

const parseToolResult = (result: unknown): unknown => {
  const value = result as {
    isError?: boolean
    content?: Array<{ type?: string; text?: string }>
  }
  const text = value.content
    ?.filter((item) => item.type === 'text' && item.text)
    .map((item) => item.text)
    .join('\n')
    .trim()

  if (value.isError) throw new Error(text ?? 'flow-mcp retornou erro')
  if (!text) return null

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

class FlowMcp {
  private client: Client | null = null
  private connecting: Promise<Client> | null = null

  private async connect(): Promise<Client> {
    if (this.client) return this.client
    if (this.connecting) return this.connecting

    this.connecting = (async () => {
      const transport = new StdioClientTransport({
        command: env.flowNode,
        args: [env.flowEntry],
        stderr: 'pipe',
      })
      const client = new Client(
        { name: 'beeletronic-orchestrator', version: '0.1.0' },
        { capabilities: {} },
      )
      await client.connect(transport)
      this.client = client
      return client
    })()

    try {
      return await this.connecting
    } finally {
      this.connecting = null
    }
  }

  async call(name: string, args: Json = {}): Promise<unknown> {
    const client = await this.connect()
    const result = await client.callTool({ name, arguments: args })
    return parseToolResult(result)
  }

  async status(): Promise<{
    flow?: { signedIn?: boolean; inProject?: boolean; hint?: string }
  }> {
    return (await this.call('flow_status', { detailed: false })) as {
      flow?: { signedIn?: boolean; inProject?: boolean; hint?: string }
    }
  }

  async ensureProject(title: string): Promise<void> {
    const status = await this.status()
    if (!status.flow?.signedIn) {
      throw new Error('Flow não está autenticado. Abra o Flow Studio e faça login.')
    }
    if (!status.flow.inProject) {
      await this.call('flow_new_project', { title })
    }
  }

  async newProject(title: string): Promise<void> {
    const status = await this.status()
    if (!status.flow?.signedIn) {
      throw new Error('Flow não está autenticado. Abra o Flow Studio e faça login.')
    }
    await this.call('flow_new_project', { title })
  }

  async generateImages(params: {
    project: string
    prompts: string[]
    aspect: '9:16' | '1:1'
    referenceImages: string[]
  }): Promise<{ files: string[] }> {
    await this.newProject(params.project)

    const references = params.referenceImages.map((image, index) => ({
      image,
      name: index === 0 ? 'product' : `person-${index}`,
    }))
    const names = references.map((reference) => reference.name)

    try {
      const generated = (await this.call('flow_agent_images', {
        project: params.project,
        scenes: params.prompts,
        aspect_ratio: params.aspect,
        references,
        scene_references: params.prompts.map(() => names),
      })) as { jobs?: Array<{ id?: string }> }

      const ids = (generated.jobs ?? [])
        .map((job) => job.id)
        .filter((id): id is string => typeof id === 'string')

      let latest: { finished?: boolean; jobs?: Json[] } = generated
      for (let attempt = 0; attempt < 120; attempt++) {
        latest = (await this.call('flow_wait', {
          ...(ids.length > 0 ? { job_ids: ids } : {}),
          timeout_seconds: 40,
        })) as { finished?: boolean; jobs?: Json[] }

        if (latest.finished) break
      }

      const jobs = latest.jobs ?? []
      const files = jobs
        .flatMap((job) => {
          const value = job.files
          return Array.isArray(value)
            ? value.filter((file): file is string => typeof file === 'string')
            : []
        })
        .filter((file) => /\.(jpe?g|png|webp)$/i.test(file))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

      if (files.length !== params.prompts.length) {
        const error = jobs
          .map((job) => (typeof job.error === 'string' ? job.error : ''))
          .filter(Boolean)
          .join('; ')
        throw new Error(error || 'Flow Agent não devolveu todas as imagens')
      }
      return { files }
    } catch (error) {
      console.warn(
        '[flow] agent images falhou, caindo para flow_generate:',
        error instanceof Error ? error.message : error,
      )
      return this.generateImagesSequential(params)
    }
  }

  private async generateImagesSequential(params: {
    project: string
    prompts: string[]
    aspect: '9:16' | '1:1'
    referenceImages: string[]
  }): Promise<{ files: string[] }> {
    const generated = (await this.call('flow_generate', {
      project: params.project,
      scenes: params.prompts.map((prompt, index) => ({
        prompt,
        type: 'image',
        model: 'Nano Banana',
        aspect_ratio: params.aspect,
        max_credits: 0,
        reference_images: params.referenceImages,
        reference_previous: index > 0,
      })),
    })) as { jobs?: Array<{ id?: string }> }

    const ids = (generated.jobs ?? [])
      .map((job) => job.id)
      .filter((id): id is string => typeof id === 'string')

    let latest: { finished?: boolean; jobs?: Json[] } = generated
    for (let attempt = 0; attempt < 120; attempt++) {
      latest = (await this.call('flow_wait', {
        ...(ids.length > 0 ? { job_ids: ids } : {}),
        timeout_seconds: 40,
      })) as { finished?: boolean; jobs?: Json[] }

      if (latest.finished) break
    }

    const jobs = latest.jobs ?? []
    const files = jobs.map((job) => {
      const value = job.files
      return Array.isArray(value)
        ? value.find((file): file is string => typeof file === 'string')
        : undefined
    })
    if (files.length !== params.prompts.length || files.some((file) => !file)) {
      const error = jobs
        .map((job) => (typeof job.error === 'string' ? job.error : ''))
        .filter(Boolean)
        .join('; ')
      throw new Error(error || 'Flow não devolveu todas as imagens do storyboard')
    }
    return { files: files as string[] }
  }

  async generateClip(params: {
    project: string
    prompt: string
    aspect: '9:16' | '1:1'
    referenceImages: string[]
    duration: number
    maxCredits: number
    resolution: '360p' | '720p'
  }): Promise<{ file: string; jobs: Json[] }> {
    await this.newProject(params.project)

    const generated = (await this.call('flow_generate', {
      project: params.project,
      scenes: [
        {
          prompt: params.prompt,
          type: 'video',
          model: env.flowModel,
          aspect_ratio: params.aspect,
          duration: params.duration,
          resolution: params.resolution,
          max_credits: params.maxCredits,
          reference_images: params.referenceImages,
          retries: 1,
        },
      ],
    })) as { jobs?: Array<{ id?: string }> }

    const ids = (generated.jobs ?? [])
      .map((job) => job.id)
      .filter((id): id is string => typeof id === 'string')

    let latest: { finished?: boolean; jobs?: Json[] } = generated
    for (let attempt = 0; attempt < 90; attempt++) {
      latest = (await this.call('flow_wait', {
        ...(ids.length > 0 ? { job_ids: ids } : {}),
        timeout_seconds: 40,
      })) as { finished?: boolean; jobs?: Json[] }

      if (latest.finished) break
    }

    const jobs = latest.jobs ?? []
    const files = jobs.flatMap((job) => {
      const value = job.files
      return Array.isArray(value) ? value.filter((file) => typeof file === 'string') : []
    })
    const file = files.find((value) => value.endsWith('.mp4')) ?? files[0]
    if (!file) {
      const error = jobs
        .map((job) => (typeof job.error === 'string' ? job.error : ''))
        .filter(Boolean)
        .join('; ')
      throw new Error(error || 'Flow não devolveu arquivo de vídeo')
    }
    return { file, jobs }
  }

  async close(): Promise<void> {
    await this.client?.close()
    this.client = null
  }
}

export const flow = new FlowMcp()
