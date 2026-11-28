import { describe, expect, it } from 'bun:test'
import {
  ALLOWED_DOCUMENT_IMAGE_MIME_TYPES,
  detectImageMimeFromMagicBytes,
  formatFileSize,
  ImageUploadMetaSchema,
  MAX_IMAGE_UPLOAD_BYTES,
  validateImageFile,
  validateImageMagicBytes,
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

  it('detects and validates JPEG, PNG, and WebP magic bytes while rejecting spoofed files', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0])
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ])
    const html = new TextEncoder().encode('<svg onload=alert(1)>')

    expect(detectImageMimeFromMagicBytes(jpeg)).toBe('image/jpeg')
    expect(detectImageMimeFromMagicBytes(png)).toBe('image/png')
    expect(detectImageMimeFromMagicBytes(webp)).toBe('image/webp')
    expect(detectImageMimeFromMagicBytes(html)).toBeNull()

    expect(validateImageMagicBytes(jpeg, 'image/jpeg')).toBe(true)
    expect(validateImageMagicBytes(png, 'image/jpeg')).toBe(false)
    expect(validateImageMagicBytes(html, 'image/png')).toBe(false)
  })

  it('formats file sizes in B, KB, and MB', () => {
    expect(formatFileSize(500)).toBe('500 B')
    expect(formatFileSize(1024)).toBe('1 KB')
    expect(formatFileSize(1024 * 500)).toBe('500 KB')
    expect(formatFileSize(1024 * 1024 * 1.5)).toBe('1.5 MB')
  })
})
