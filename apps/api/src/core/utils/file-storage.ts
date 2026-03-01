import { mkdir, writeFile } from 'node:fs/promises'
import { join, extname } from 'node:path'

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png'])
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png'])
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const UPLOADS_BASE_DIR = process.env['UPLOADS_DIR'] ?? 'uploads'

export interface UploadedFile {
  filename: string
  mimetype: string
  data: Buffer
}

export interface SavedFile {
  url: string
  filename: string
}

export class FileStorageError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'FileStorageError'
  }
}

/**
 * Validate and save an uploaded file to `uploads/objek/:id/` directory.
 * Returns the public URL path.
 */
export async function saveObjekFoto(
  objekId: string,
  file: UploadedFile,
): Promise<SavedFile> {
  // Validate MIME type
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    throw new FileStorageError(
      'INVALID_FILE_TYPE',
      'Hanya file JPEG dan PNG yang diizinkan',
    )
  }

  // Validate extension
  const ext = extname(file.filename).toLowerCase()
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new FileStorageError(
      'INVALID_FILE_TYPE',
      'Hanya file JPEG dan PNG yang diizinkan',
    )
  }

  // Validate size
  if (file.data.byteLength > MAX_FILE_SIZE_BYTES) {
    throw new FileStorageError(
      'FILE_TOO_LARGE',
      'Ukuran file melebihi batas 5MB',
    )
  }

  // Ensure directory exists
  const dir = join(UPLOADS_BASE_DIR, 'objek', objekId)
  await mkdir(dir, { recursive: true })

  // Generate unique filename to avoid collisions
  const uniqueFilename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`
  const filePath = join(dir, uniqueFilename)

  await writeFile(filePath, file.data)

  const url = `/uploads/objek/${objekId}/${uniqueFilename}`
  return { url, filename: uniqueFilename }
}
