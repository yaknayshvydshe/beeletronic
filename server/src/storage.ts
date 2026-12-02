import { createHash } from 'node:crypto'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { env } from './env'

export const ensureStorage = async (): Promise<void> => {
  await mkdir(env.storageDir, { recursive: true })
  await mkdir(join(env.storageDir, 'uploads'), { recursive: true })
  await mkdir(join(env.storageDir, 'jobs'), { recursive: true })
  await mkdir(join(env.storageDir, 'output'), { recursive: true })
}

export const absolutePath = (key: string): string => {
  const full = resolve(join(env.storageDir, key))
  const root = resolve(env.storageDir)
  if (full !== root && !full.startsWith(root + sep)) {
    throw new Error('storage key fora da raiz')
  }
  return full
}

export const saveBuffer = async (
  key: string,
  bytes: Uint8Array,
): Promise<void> => {
  const full = absolutePath(key)
  await mkdir(dirname(full), { recursive: true })
  await writeFile(full, bytes)
}

export const loadBuffer = async (key: string): Promise<Buffer> =>
  readFile(absolutePath(key))

export const fileSize = async (key: string): Promise<number> => {
  const info = await stat(absolutePath(key))
  return info.size
}

export const sha256 = (bytes: Uint8Array): Buffer =>
  createHash('sha256').update(bytes).digest()

export const extensionFor = (mime: string): string => {
  const map: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'video/mp4': '.mp4',
  }
  return map[mime] ?? '.bin'
}

export const keyForUpload = (id: string, mime: string): string =>
  `uploads/${id}${extensionFor(mime)}`

export const keyForJobFile = (
  jobId: string,
  name: string,
  mime: string,
): string => `jobs/${jobId}/${name}${extensionFor(mime)}`

export const keyForOutput = (jobId: string, name: string, mime: string): string =>
  `output/${jobId}/${name}${extensionFor(mime)}`

export const publicPathForKey = (key: string): string =>
  `/media/${key.split('/').map(encodeURIComponent).join('/')}`

export const assertImage = (mime: string): void => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
    throw new Error('formato de imagem não aceito')
  }
}

export const guessMime = (key: string): string => {
  const ext = extname(key).toLowerCase()
  const map: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
  }
  return map[ext] ?? 'application/octet-stream'
}
