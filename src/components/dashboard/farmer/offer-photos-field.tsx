'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ImagePlus, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { uploadImageToR2 } from '@/lib/api/upload-image'
import { isSafeOfferPhotoUrl } from '@/lib/data/offer-detail-helpers'
import { MAX_IMAGE_UPLOAD_MB, validateImageFile } from '@/lib/validation/file-upload'

const MAX_OFFER_PHOTOS = 5

interface OfferPhotosFieldProps {
  photos: string[]
  onChange: (nextPhotos: string[]) => void
}

export function OfferPhotosField({ photos, onChange }: OfferPhotosFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  async function handleFilesSelected(files: FileList | null) {
    if (!files || files.length === 0) return

    const remainingSlots = MAX_OFFER_PHOTOS - photos.length
    if (remainingSlots <= 0) {
      toast.error(`Maksimal ${MAX_OFFER_PHOTOS} foto per penawaran`)
      return
    }

    const selectedFiles = Array.from(files).slice(0, remainingSlots)
    setIsUploading(true)
    const uploadedUrls: string[] = []

    try {
      for (const file of selectedFiles) {
        const validationError = validateImageFile(file)
        if (validationError) {
          toast.error(validationError)
          continue
        }
        const result = await uploadImageToR2(file, 'offer_photo')
        const photoUrl = result.publicUrl ?? `/api/uploads/${encodeURIComponent(result.objectKey)}`
        if (isSafeOfferPhotoUrl(photoUrl)) {
          uploadedUrls.push(photoUrl)
        }
      }

      if (uploadedUrls.length > 0) {
        onChange([...photos, ...uploadedUrls])
        toast.success(`${uploadedUrls.length} foto penawaran berhasil diunggah`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah foto penawaran')
    } finally {
      setIsUploading(false)
      if (inputRef.current) {
        inputRef.current.value = ''
      }
    }
  }

  function handleRemove(index: number) {
    onChange(photos.filter((_, idx) => idx !== index))
  }

  return (
    <Field>
      <FieldLabel>
        Foto Kondisi Panen ({photos.length}/{MAX_OFFER_PHOTOS})
      </FieldLabel>
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5'>
        {photos.map((url, index) => (
          <div
            key={`${url}-${index}`}
            className='group relative aspect-square overflow-hidden rounded-lg border bg-muted'
          >
            <Image
              src={url}
              alt={`Foto panen ${index + 1}`}
              fill
              unoptimized
              sizes='160px'
              className='object-cover'
            />
            <Button
              type='button'
              size='icon-sm'
              variant='destructive'
              aria-label={`Hapus foto ${index + 1}`}
              onClick={() => handleRemove(index)}
              className='absolute top-1.5 right-1.5'
            >
              <Trash2 aria-hidden='true' />
            </Button>
          </div>
        ))}

        {photos.length < MAX_OFFER_PHOTOS && (
          <Button
            type='button'
            variant='outline'
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className='h-auto aspect-square w-full flex-col gap-1.5 border-dashed text-muted-foreground hover:border-primary hover:text-primary'
          >
            {isUploading ? <Spinner /> : <ImagePlus aria-hidden='true' />}
            <span>{isUploading ? 'Mengunggah...' : 'Tambah Foto'}</span>
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type='file'
        accept='image/jpeg,image/png,image/webp'
        multiple
        className='sr-only'
        onChange={(e) => handleFilesSelected(e.target.files)}
      />
      <FieldDescription>
        Unggah foto asli hasil panen (maksimal {MAX_OFFER_PHOTOS} foto, masing-masing maks{' '}
        {MAX_IMAGE_UPLOAD_MB} MB, format JPG/PNG/WebP).
      </FieldDescription>
    </Field>
  )
}
