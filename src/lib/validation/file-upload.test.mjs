import { describe, expect, it } from 'bun:test'
import {
  ALLOWED_DOCUMENT_IMAGE_MIME_TYPES,
  ImageUploadMetaSchema,
  MAX_IMAGE_UPLOAD_BYTES,
  validateImageFile,
} from './file-upload'

describe('global file-upload validation', () => {
  it('enforces 2 MB max size and allowed image MIME types', () => {
    expect(MAX_IMAGE_UPLOAD_BYTES).toBe(2 * 1024 * 1024)
    expect(validateImageFile(null)).toContain('Pilih file')
    expect(validateImageFile({ name: 'doc.pdf', type: 'application/pdf', size: 1024 })).toContain(
      'Format foto'
    )
    expect(validateImageFile({ name: 'empty.jpg', type: 'image/jpeg', size: 0 })).toContain(
      'tidak valid'
    )
    expect(
      validateImageFile({
        name: 'oversize.png',
        type: 'image/png',
        size: MAX_IMAGE_UPLOAD_BYTES + 1,
      })
    ).toContain('2 MB')
    expect(
      validateImageFile({ name: 'ok.webp', type: 'image/webp', size: MAX_IMAGE_UPLOAD_BYTES })
    ).toBeNull()
  })

  it('supports stricter document image MIME types (JPG/PNG only)', () => {
    expect(
      validateImageFile(
        { name: 'ktp.webp', type: 'image/webp', size: 1024 },
        {
          allowedTypes: ALLOWED_DOCUMENT_IMAGE_MIME_TYPES,
          formatMessage: 'Format foto harus JPG atau PNG.',
        }
      )
    ).toBe('Format foto harus JPG atau PNG.')
  })

  it('validates metadata with ImageUploadMetaSchema', () => {
    expect(
      ImageUploadMetaSchema.safeParse({
        name: 'panen.jpg',
        type: 'image/jpeg',
        size: MAX_IMAGE_UPLOAD_BYTES,
      }).success
    ).toBe(true)

    expect(
      ImageUploadMetaSchema.safeParse({
        name: 'panen.jpg',
        type: 'image/jpeg',
        size: MAX_IMAGE_UPLOAD_BYTES + 1,
      }).success
    ).toBe(false)
  })
})
