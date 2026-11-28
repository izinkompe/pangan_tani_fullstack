'use client'

import { useState } from 'react'
import Image from 'next/image'
import { AlertCircle, ImagePlus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { Upload, UploadTrigger } from '@/components/ui/upload'
import { uploadImageToR2 } from '@/lib/api/upload-image'
import { isSafeAvatarUrl } from '@/lib/data/profile-helpers'
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_IMAGE_UPLOAD_MB,
  formatFileSize,
  validateImageFile,
} from '@/lib/validation/file-upload'

interface StoreMediaFieldsProps {
  logoImage?: string | null
  coverImage?: string | null
  onLogoChange: (url: string | null) => void
  onCoverChange: (url: string | null) => void
}

function MediaSlot({
  id,
  label,
  purpose,
  value,
  aspectClass,
  onChange,
}: {
  id: string
  label: string
  purpose: 'store_logo' | 'store_cover'
  value?: string | null
  aspectClass: string
  onChange: (url: string | null) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastFileSize, setLastFileSize] = useState<number | null>(null)
  const safeUrl = isSafeAvatarUrl(value)

  async function handleSelectFile(file: File | undefined) {
    if (!file) return
    setError(null)
    const validationError = validateImageFile(file)
    if (validationError) {
      setError(validationError)
      return
    }
    setUploading(true)
    try {
      const uploaded = await uploadImageToR2(file, purpose)
      const nextUrl = uploaded.publicUrl ?? `/api/uploads/${encodeURIComponent(uploaded.objectKey)}`
      onChange(nextUrl)
      setLastFileSize(file.size)
      toast.success(`${label} berhasil diunggah.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className='flex flex-wrap items-center gap-4'>
        {safeUrl && (
          <div
            className={`relative overflow-hidden rounded-lg border border-border bg-muted ${aspectClass}`}
          >
            <Image
              src={safeUrl}
              alt={label}
              fill
              unoptimized
              sizes='160px'
              className='object-cover'
            />
          </div>
        )}
        <div className='flex flex-wrap items-center gap-2'>
          <Upload
            autoUpload={false}
            accept={[...ALLOWED_IMAGE_MIME_TYPES]}
            maxSize={MAX_IMAGE_UPLOAD_BYTES}
            maxFiles={1}
            onAdd={(items) => void handleSelectFile(items[0]?.file)}
            onReject={(item) => void handleSelectFile(item.file)}
            className='w-auto'
          >
            <UploadTrigger id={id} variant='outline' size='sm' disabled={uploading}>
              {uploading ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <ImagePlus data-icon='inline-start' aria-hidden='true' />
              )}
              <span>{safeUrl ? 'Ganti gambar' : 'Unggah gambar'}</span>
            </UploadTrigger>
          </Upload>
          {safeUrl && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                onChange(null)
                setLastFileSize(null)
              }}
            >
              <Trash2 data-icon='inline-start' aria-hidden='true' />
              <span>Hapus</span>
            </Button>
          )}
        </div>
      </div>
      <FieldDescription>
        Format JPG, PNG, atau WebP maksimal {MAX_IMAGE_UPLOAD_MB} MB
        {lastFileSize !== null ? ` (terunggah ${formatFileSize(lastFileSize)})` : ''}.
      </FieldDescription>
      {error && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </Field>
  )
}

export function StoreMediaFields({
  logoImage,
  coverImage,
  onLogoChange,
  onCoverChange,
}: StoreMediaFieldsProps) {
  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
      <MediaSlot
        id='store-logo-upload'
        label='Logo toko'
        purpose='store_logo'
        value={logoImage}
        aspectClass='size-20 aspect-square shrink-0'
        onChange={onLogoChange}
      />
      <MediaSlot
        id='store-cover-upload'
        label='Sampul toko'
        purpose='store_cover'
        value={coverImage}
        aspectClass='aspect-video w-36 shrink-0'
        onChange={onCoverChange}
      />
    </div>
  )
}
