export type StoryboardKind = 'hook' | 'detail' | 'context' | 'use' | 'close'

export type StoryboardFrame = {
  idx: number
  kind: StoryboardKind
  descricao: string
  camera: string
  movimento: string
  luz: string
  prompt_imagem: string
  prompt_video: string
  duration_s: number
  keyframe: boolean
}

export type Storyboard = {
  analysis: {
    produto: string
    categoria: string
    materiais: string[]
    cores: string[]
    angulo: string
    confianca: number
    motivo?: string
  }
  frames: StoryboardFrame[]
}

export type Brief = {
  produtoHint?: string
  tom?: string
  formato?: '9:16' | '1:1' | '16:9'
  duracaoAlvoS?: number
  idioma?: string
  cta?: string
  estilo?: string
}

export type JobStatus =
  | 'created'
  | 'analyzing'
  | 'storyboard_ready'
  | 'rendering'
  | 'assembling'
  | 'done'
  | 'failed'
  | 'cancelled'
  | 'expired'

export type AssetRow = {
  id: string
  user_id: string
  job_id: string | null
  kind: string
  storage_key: string
  width: number | null
  height: number | null
  duration_s: string | null
  sha256: Buffer | null
  bytes: string | null
  meta: Record<string, unknown>
  expires_at: Date
  created_at: Date
}

export type JobRow = {
  id: string
  user_id: string
  status: JobStatus
  source_asset_id: string
  person_asset_id: string | null
  storyboard_sheet_asset_id: string | null
  final_video_asset_id: string | null
  final_square_asset_id: string | null
  brief: Brief
  analysis: Storyboard['analysis'] | null
  reserved_credits: number
  settled_credits: number
  budget_micro_usd: string | null
  quality: 'draft' | 'final'
  error_code: string | null
  attempt: number
  created_at: Date
  finished_at: Date | null
}

export type FrameRow = {
  id: string
  job_id: string
  idx: number
  kind: StoryboardKind
  descricao: string
  camera: string | null
  movimento: string | null
  luz: string | null
  prompt_imagem: string
  prompt_video: string
  duration_s: number
  provider_id: string
  credits: number
  approved: boolean
  is_keyframe: boolean
  render_status: string
  provider_job_id: string | null
  image_asset_id: string | null
  clip_asset_id: string | null
}
