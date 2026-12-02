import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import sharp, { type OverlayOptions } from 'sharp'
import { env } from './env'

const exec = promisify(execFile)

export type SheetFrame = {
  idx: number
  kind: string
  bytes: Buffer
}

export const composeStoryboardSheet = async (
  frames: SheetFrame[],
  aspect: '9:16' | '1:1',
): Promise<Buffer> => {
  const cellW = 360
  const cellH = aspect === '9:16' ? 640 : 360
  const cols = 2
  const rows = Math.ceil(frames.length / cols)
  const width = cellW * cols
  const height = cellH * rows

  const composites: OverlayOptions[] = []

  for (const [index, frame] of frames.entries()) {
    const left = (index % cols) * cellW
    const top = Math.floor(index / cols) * cellH
    const image = await sharp(frame.bytes)
      .resize(cellW, cellH, { fit: 'cover', position: 'centre' })
      .png()
      .toBuffer()
    composites.push({ input: image, left, top })

    const label = Buffer.from(
      `<svg width="${cellW}" height="34">
        <rect width="${cellW}" height="34" fill="#0a0a0b" opacity="0.88"/>
        <text x="12" y="23" fill="#fedd24" font-family="monospace" font-size="16" letter-spacing="2">${String(frame.idx).padStart(2, '0')} · ${frame.kind.toUpperCase()}</text>
      </svg>`,
    )
    composites.push({ input: label, left, top })
  }

  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 10, g: 10, b: 11 },
    },
  })
    .composite(composites)
    .png()
    .toBuffer()
}

export const cropSquareVideo = async (
  input: string,
  output: string,
): Promise<void> => {
  await exec(env.ffmpegPath, [
    '-y',
    '-i',
    input,
    '-vf',
    'crop=iw:iw,scale=1080:1080',
    '-c:v',
    env.ffmpegVideoCodec,
    '-b:v',
    '5M',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    '-an',
    output,
  ])
}
