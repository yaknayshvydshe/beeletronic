import { createHmac } from 'node:crypto'
import { env } from './env'

type KlingResponse = {
  code: number
  message: string
  data?: {
    task_id?: string
    task_status?: string
    task_result?: { videos?: Array<{ url?: string; duration?: string }> }
  }
}

const base64url = (value: object): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url')

const jwt = (): string => {
  const now = Math.floor(Date.now() / 1000)
  const header = base64url({ alg: 'HS256', typ: 'JWT' })
  const payload = base64url({
    iss: env.klingAk,
    exp: now + 1800,
    nbf: now - 5,
  })
  const signature = createHmac('sha256', env.klingSk)
    .update(`${header}.${payload}`)
    .digest('base64url')
  return `${header}.${payload}.${signature}`
}

const call = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  if (!env.klingAk || !env.klingSk) {
    throw new Error('Kling sem KLING_AK/KLING_SK configurados')
  }
  const response = await fetch(new URL(path, env.klingBase), {
    ...init,
    headers: {
      Authorization: `Bearer ${jwt()}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
    signal: AbortSignal.timeout(60_000),
  })
  const data = (await response.json()) as T
  if (!response.ok) throw new Error(`Kling HTTP ${response.status}: ${JSON.stringify(data)}`)
  return data
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

export const klingAvailable = (): boolean =>
  Boolean(env.klingAk && env.klingSk)

export const klingGenerateVideo = async (params: {
  image: Buffer
  prompt: string
  duration: number
  aspect: '9:16' | '1:1'
}): Promise<{ bytes: Buffer; mime: string }> => {
  const submitted = await call<KlingResponse>('/v1/videos/image2video', {
    method: 'POST',
    body: JSON.stringify({
      model_name: env.klingModel,
      image: params.image.toString('base64'),
      prompt: params.prompt.slice(0, 2500),
      negative_prompt: "texto, marca d'água, deformação, mão extra",
      duration: String(Math.min(10, Math.max(5, params.duration))),
      mode: 'std',
      cfg_scale: 0.5,
      aspect_ratio: params.aspect,
    }),
  })

  const taskId = submitted.data?.task_id
  if (submitted.code !== 0 || !taskId) {
    throw new Error(submitted.message || 'Kling não devolveu task_id')
  }

  for (let attempt = 0; attempt < 60; attempt++) {
    await sleep(4000)
    const status = await call<KlingResponse>(
      `/v1/videos/image2video/${taskId}`,
      { method: 'GET' },
    )
    if (status.data?.task_status === 'succeed') {
      const url = status.data.task_result?.videos?.[0]?.url
      if (!url) throw new Error('Kling sem URL de vídeo')
      const response = await fetch(url, { signal: AbortSignal.timeout(120_000) })
      if (!response.ok) throw new Error(`Kling download ${response.status}`)
      return {
        bytes: Buffer.from(await response.arrayBuffer()),
        mime: 'video/mp4',
      }
    }
    if (status.data?.task_status === 'failed') {
      throw new Error(`Kling falhou: ${status.message}`)
    }
  }
  throw new Error('Kling timeout')
}
