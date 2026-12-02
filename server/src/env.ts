import { join, resolve } from 'node:path'

const number = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const root = resolve(process.cwd())

export const env = {
  port: number(process.env.PORT, 8791),
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgres://postgres@127.0.0.1:5433/beeletronic',
  adminToken: process.env.ADMIN_TOKEN ?? 'dev-admin-token',
  adminUserId:
    process.env.ADMIN_USER_ID ?? '00000000-0000-0000-0000-000000000001',
  storageDir: process.env.STORAGE_DIR ?? join(root, 'server', 'data'),
  ffmpegPath: process.env.FFMPEG_PATH ?? 'ffmpeg',
  ffmpegVideoCodec: process.env.FFMPEG_VIDEO_CODEC ?? 'h264_mf',

  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiApiBase:
    process.env.GEMINI_API_BASE ??
    'https://generativelanguage.googleapis.com/v1beta',
  geminiTextModel:
    process.env.GEMINI_TEXT_MODEL ?? 'gemini-3.1-flash-lite',
  geminiImageModel:
    process.env.GEMINI_IMAGE_MODEL ?? 'gemini-3.1-flash-lite-image',
  geminiImageFallbackModel:
    process.env.GEMINI_IMAGE_FALLBACK_MODEL ?? 'gemini-nano-banana-2.1',

  flowNode: process.env.FLOW_MCP_NODE ?? 'node',
  flowEntry:
    process.env.FLOW_MCP_ENTRY ??
    'C:\\Users\\Gulak\\flow-mcp\\dist\\index.js',
  flowProjectPrefix: process.env.FLOW_PROJECT_PREFIX ?? 'beeletronic',
  flowModel: process.env.FLOW_MODEL ?? 'Omni 1.2 Flash',
  flowResolution: (process.env.FLOW_RESOLUTION ?? '720p') as '360p' | '720p',
  flowDuration: number(process.env.FLOW_DURATION, 8),
  flowMaxCredits: number(process.env.FLOW_MAX_CREDITS, 30),

  klingAk: process.env.KLING_AK ?? '',
  klingSk: process.env.KLING_SK ?? '',
  klingBase:
    process.env.KLING_BASE ?? 'https://api-singapore.klingai.com',
  klingModel: process.env.KLING_MODEL ?? 'kling-v1-6',

  maxUploadBytes: number(process.env.MAX_UPLOAD_BYTES, 12 * 1024 * 1024),
  allowedOrigins: (
    process.env.ALLOWED_ORIGINS ??
    [
      'https://beeletronic.vercel.app',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
      'http://127.0.0.1:4173',
    ].join(',')
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const
