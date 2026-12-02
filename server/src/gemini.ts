import { env } from './env'
import type { Storyboard } from './types'

type InteractionPart =
  | { type: 'text'; text: string }
  | { type: 'image'; mime_type: string; data: string }

type InteractionResponse = {
  id?: string
  status?: string
  steps?: Array<{
    type?: string
    content?: Array<{
      type?: string
      text?: string
      data?: string
      mime_type?: string
      inline_data?: { data?: string; mime_type?: string }
    }>
  }>
  error?: { message?: string; code?: number | string }
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

const headers = (): Record<string, string> => ({
  'x-goog-api-key': env.geminiApiKey,
  'Api-Revision': '2026-05-20',
  'Content-Type': 'application/json',
})

const parseError = async (response: Response): Promise<string> => {
  const text = await response.text().catch(() => '')
  return text.slice(0, 600) || `HTTP ${response.status}`
}

const request = async (
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<InteractionResponse> => {
  if (!env.geminiApiKey) throw new Error('GEMINI_API_KEY ausente')

  let last = ''
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(`${env.geminiApiBase}/interactions`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (response.ok) return (await response.json()) as InteractionResponse

    last = await parseError(response)
    if ([429, 500, 502, 503, 504].includes(response.status) && attempt < 3) {
      await sleep(2500 * attempt)
      continue
    }
    throw new Error(`Gemini ${response.status}: ${last}`)
  }
  throw new Error(`Gemini falhou: ${last}`)
}

const modelOutput = (response: InteractionResponse) => {
  const steps = response.steps ?? []
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i]?.type === 'model_output') return steps[i]
  }
  return undefined
}

const extractText = (response: InteractionResponse): string => {
  const content = modelOutput(response)?.content ?? []
  const text = content
    .filter((part) => part.type === 'text' && part.text)
    .map((part) => part.text)
    .join('\n')
    .trim()
  if (!text) throw new Error('Gemini não devolveu texto')
  return text
}

const extractImage = (
  response: InteractionResponse,
): { data: Buffer; mime: string } => {
  const content = modelOutput(response)?.content ?? []
  for (const part of content) {
    const data = part.data ?? part.inline_data?.data
    if ((part.type === 'image' || data) && data) {
      return {
        data: Buffer.from(data, 'base64'),
        mime: part.mime_type ?? part.inline_data?.mime_type ?? 'image/jpeg',
      }
    }
  }
  throw new Error('Gemini não devolveu imagem')
}

export const geminiText = async (params: {
  prompt: string
  system?: string
  schema: Record<string, unknown>
  images?: Array<{ bytes: Buffer; mime: string }>
  model?: string
}): Promise<string> => {
  const input: InteractionPart[] = [
    ...(params.system ? [{ type: 'text' as const, text: params.system }] : []),
    { type: 'text', text: params.prompt },
    ...(params.images ?? []).map((image) => ({
      type: 'image' as const,
      mime_type: image.mime,
      data: image.bytes.toString('base64'),
    })),
  ]

  const response = await request(
    {
      model: params.model ?? env.geminiTextModel,
      input,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: params.schema,
      },
    },
    120_000,
  )
  return extractText(response)
}

export const geminiImage = async (params: {
  prompt: string
  images?: Array<{ bytes: Buffer; mime: string }>
  aspect: '9:16' | '1:1' | '16:9'
  model?: string
  imageSize?: '1K' | '2K' | '4K'
}): Promise<{ data: Buffer; mime: string; model: string }> => {
  const models = [
    params.model ?? env.geminiImageModel,
    env.geminiImageFallbackModel,
  ].filter((value, index, all) => all.indexOf(value) === index)

  let last: unknown
  for (const model of models) {
    try {
      const response = await request(
        {
          model,
          input: [
            { type: 'text', text: params.prompt },
            ...(params.images ?? []).map((image) => ({
              type: 'image',
              mime_type: image.mime,
              data: image.bytes.toString('base64'),
            })),
          ],
          response_format: {
            type: 'image',
            mime_type: 'image/jpeg',
            aspect_ratio: params.aspect,
            image_size: params.imageSize ?? '1K',
          },
        },
        180_000,
      )
      const image = extractImage(response)
      return { ...image, model }
    } catch (error) {
      last = error
    }
  }
  throw last instanceof Error ? last : new Error('Gemini image falhou')
}

const storyboardSchema = {
  type: 'object',
  properties: {
    analysis: {
      type: 'object',
      properties: {
        produto: { type: 'string' },
        categoria: { type: 'string' },
        materiais: { type: 'array', items: { type: 'string' } },
        cores: { type: 'array', items: { type: 'string' } },
        angulo: { type: 'string' },
        confianca: { type: 'number' },
        motivo: { type: 'string' },
      },
      required: ['produto', 'categoria', 'materiais', 'cores', 'angulo', 'confianca'],
    },
    frames: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          kind: {
            type: 'string',
            enum: ['hook', 'detail', 'context', 'use', 'close'],
          },
          descricao: { type: 'string' },
          camera: { type: 'string' },
          movimento: { type: 'string' },
          luz: { type: 'string' },
          prompt_imagem: { type: 'string' },
          prompt_video: { type: 'string' },
          duration_s: { type: 'integer', minimum: 4, maximum: 10 },
          keyframe: { type: 'boolean' },
        },
        required: [
          'idx', 'kind', 'descricao', 'camera', 'movimento', 'luz',
          'prompt_imagem', 'prompt_video', 'duration_s', 'keyframe',
        ],
      },
    },
  },
  required: ['analysis', 'frames'],
}

const SYSTEM = `Você é diretor de arte de vídeo de produto da Beeletronic.
Recebe uma foto de produto e, opcionalmente, uma foto de pessoa, e devolve um
storyboard de exatamente 10 painéis para um comercial curto de 8 segundos.

Regras absolutas:
1. O produto é intocável. Nunca invente partes, logos, botões, materiais ou cores
   que não estejam visíveis. Se algo está fora de quadro, mantenha fora.
2. Se houver pessoa, preserve o rosto, cabelo, óculos, roupa e proporções da
   pessoa enviada. Não invente outra pessoa.
3. Extraia primeiro os atributos reais: categoria, materiais, paleta, acabamento,
   ângulo, qualidade da luz.
4. Arco dos 10 painéis: hook, detail, context, use, close, repetindo os tipos
   conforme a narrativa. Marque exatamente 5 painéis como keyframe=true.
5. Cada painel descreve enquadramento, lente, movimento de câmera, luz e um
   prompt de imagem autocontido em inglês.
6. Continuidade: mesma paleta, mesma direção de luz, mesmo produto e mesma pessoa
   em todos os painéis. Sem texto sobreposto, sem marca d'água, sem mãos
   deformadas em foco.
7. Duração por painel entre 4 e 10 s. O vídeo final é um único clipe de 8 s.
8. Se a foto não permitir leitura confiável, devolva confianca < 0.55 e o motivo.
9. Responda somente JSON válido, sem markdown.`

export const generateStoryboard = async (params: {
  product: { bytes: Buffer; mime: string }
  person?: { bytes: Buffer; mime: string }
  brief: {
    produtoHint?: string
    tom?: string
    formato?: string
    duracaoAlvoS?: number
    idioma?: string
    cta?: string
    estilo?: string
  }
}): Promise<Storyboard> => {
  const images = [params.product, ...(params.person ? [params.person] : [])]
  const prompt = `Brief:
- produto: ${params.brief.produtoHint ?? 'identifique na foto'}
- tom: ${params.brief.tom ?? 'premium_silencioso'}
- formato: ${params.brief.formato ?? '9:16'}
- duração alvo: ${params.brief.duracaoAlvoS ?? 8}s
- idioma: ${params.brief.idioma ?? 'pt-BR'}
- CTA: ${params.brief.cta ?? 'nenhum'}
- estilo: ${params.brief.estilo ?? 'escolher por projeto'}

Analise as imagens e produza o storyboard de 10 painéis.`

  const raw = await geminiText({
    prompt,
    system: SYSTEM,
    schema: storyboardSchema,
    images,
  })

  let parsed: Storyboard
  try {
    parsed = JSON.parse(raw) as Storyboard
  } catch {
    throw new Error('Gemini devolveu JSON inválido para o storyboard')
  }

  if (!Array.isArray(parsed.frames) || parsed.frames.length !== 10) {
    throw new Error('storyboard precisa de exatamente 10 painéis')
  }
  const kinds = ['hook', 'detail', 'context', 'use', 'close'] as const
  parsed.frames = parsed.frames.map((frame, index) => ({
    ...frame,
    idx: index + 1,
    kind: kinds.includes(frame.kind) ? frame.kind : kinds[index % kinds.length]!,
    duration_s: Math.min(10, Math.max(4, Number(frame.duration_s) || 4)),
    keyframe: Boolean(frame.keyframe),
  }))
  if (parsed.analysis.confianca < 0.55) {
    throw new Error(
      `LOW_CONFIDENCE: ${parsed.analysis.motivo ?? 'foto com baixa confiança'}`,
    )
  }
  const keyframes = parsed.frames.filter((frame) => frame.keyframe).length
  if (keyframes !== 5) {
    parsed.frames = parsed.frames.map((frame, index) => ({
      ...frame,
      keyframe: index < 5,
    }))
  }
  return parsed
}
