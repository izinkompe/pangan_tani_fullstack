import { ApiError } from '@/lib/api/errors'
import type { UploadPurpose } from './uploads.dto'

export function assertOwnedObjectKey(
  objectKey: string,
  expectedPurpose: UploadPurpose,
  userId: string,
  label: string
): string {
  const trimmed = objectKey.trim()
  const prefix = `${expectedPurpose}/${userId}/`
  const hasForbiddenSegment =
    !trimmed ||
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    trimmed.includes('\0') ||
    !trimmed.startsWith(prefix) ||
    trimmed.length <= prefix.length

  if (hasForbiddenSegment) {
    throw new ApiError(
      400,
      `Kunci berkas ${label} tidak valid atau bukan milik akun Anda`,
      'INVALID_OBJECT_KEY'
    )
  }

  return trimmed
}
