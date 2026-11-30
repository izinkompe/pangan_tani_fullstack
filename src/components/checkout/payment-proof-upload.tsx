'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useForm } from '@tanstack/react-form'
import { AlertCircle, ImageUp, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import {
  Upload,
  UploadDropzone,
  UploadDropzoneDescription,
  UploadDropzoneHeader,
  UploadDropzoneMedia,
  UploadDropzoneTitle,
} from '@/components/ui/upload'
import { useSubmitPaymentProof } from '@/hooks/api/use-payments'
import {
  ALLOWED_PAYMENT_PROOF_TYPES,
  isSafeProofImageUrl,
  MAX_PAYMENT_PROOF_BYTES,
  validatePaymentProofFile,
} from '@/lib/data/checkout-helpers'

interface PaymentProofUploadProps {
  orderId: string
  isReupload: boolean
  disabled: boolean
  existingProofUrl?: string
  onSubmitted?: () => void
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Gagal membaca file gambar.'))
      }
    }
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })
}

export function PaymentProofUpload({
  orderId,
  isReupload,
  disabled,
  existingProofUrl,
  onSubmitted,
}: PaymentProofUploadProps) {
  const submitPaymentMutation = useSubmitPaymentProof(orderId)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      notes: '',
    },
    onSubmit: async ({ value }) => {
      if (disabled) return

      const validationError = validatePaymentProofFile(
        selectedFile
          ? {
              name: selectedFile.name,
              type: selectedFile.type,
              size: selectedFile.size,
            }
          : null
      )

      if (validationError || !previewDataUrl) {
        setFileError(validationError || 'Pilih foto bukti transfer berformat JPG atau PNG.')
        return
      }

      await submitPaymentMutation.mutateAsync({
        proofUrl: previewDataUrl,
        notes: value.notes.trim() || undefined,
      })

      onSubmitted?.()
    },
  })

  async function handlePickedFile(nextFile: File | undefined) {
    if (!nextFile) {
      return
    }

    const validationError = validatePaymentProofFile({
      name: nextFile.name,
      type: nextFile.type,
      size: nextFile.size,
    })

    if (validationError) {
      setSelectedFile(null)
      setPreviewDataUrl(null)
      setFileError(validationError)
      return
    }

    try {
      const dataUrl = await readFileAsDataUrl(nextFile)
      setSelectedFile(nextFile)
      setPreviewDataUrl(dataUrl)
      setFileError(null)
    } catch {
      setSelectedFile(null)
      setPreviewDataUrl(null)
      setFileError('File gambar tidak dapat dibaca. Pilih foto lain.')
    }
  }

  function handleClearFile() {
    setSelectedFile(null)
    setPreviewDataUrl(null)
    setFileError(null)
  }

  const safePreview = isSafeProofImageUrl(previewDataUrl ?? existingProofUrl)
  const hasFileError = Boolean(fileError)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isReupload ? 'Unggah ulang bukti transfer' : 'Unggah bukti transfer'}
        </CardTitle>
        <CardDescription>
          Administrator mencocokkan bukti ini dengan dana masuk sebelum pesanan disiapkan.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
          className='flex flex-col gap-5'
        >
          {submitPaymentMutation.isError && (
            <Alert variant='destructive'>
              <AlertCircle aria-hidden='true' />
              <AlertDescription>{submitPaymentMutation.error.message}</AlertDescription>
            </Alert>
          )}

          <FieldGroup>
            <Field data-invalid={hasFileError || undefined}>
              <FieldLabel htmlFor='payment-proof-file'>Foto bukti transfer</FieldLabel>
              <FieldDescription id='payment-proof-hint'>
                Format JPG atau PNG, ukuran maksimal 2 MB.
              </FieldDescription>

              <div className='flex flex-col gap-3'>
                <Upload
                  autoUpload={false}
                  accept={[...ALLOWED_PAYMENT_PROOF_TYPES]}
                  maxSize={MAX_PAYMENT_PROOF_BYTES}
                  maxFiles={1}
                  disabled={disabled || submitPaymentMutation.isPending}
                  onAdd={(items) => void handlePickedFile(items[0]?.file)}
                  onReject={(item) => void handlePickedFile(item.file)}
                >
                  <UploadDropzone
                    id='payment-proof-file'
                    size='sm'
                    aria-describedby={
                      hasFileError ? 'payment-proof-hint payment-proof-error' : 'payment-proof-hint'
                    }
                    aria-invalid={hasFileError || undefined}
                    className='bg-muted/30'
                  >
                    <UploadDropzoneHeader>
                      <UploadDropzoneMedia />
                      <UploadDropzoneTitle>
                        Ketuk atau seret foto bukti transfer
                      </UploadDropzoneTitle>
                      <UploadDropzoneDescription>
                        Format JPG atau PNG, maksimal 2 MB
                      </UploadDropzoneDescription>
                    </UploadDropzoneHeader>
                  </UploadDropzone>
                </Upload>

                {selectedFile && (
                  <div className='flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm'>
                    <span className='truncate font-medium text-foreground'>
                      {selectedFile.name}
                    </span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='xs'
                      onClick={handleClearFile}
                      disabled={submitPaymentMutation.isPending}
                    >
                      <Trash2 data-icon='inline-start' aria-hidden='true' />
                      Hapus
                    </Button>
                  </div>
                )}

                {safePreview && (
                  <div className='overflow-hidden rounded-lg border border-border bg-background'>
                    <Image
                      src={safePreview}
                      alt='Pratinjau bukti transfer'
                      width={640}
                      height={360}
                      unoptimized
                      className='max-h-64 w-full object-contain'
                    />
                  </div>
                )}
              </div>

              {hasFileError && (
                <FieldError id='payment-proof-error' errors={[{ message: fileError as string }]} />
              )}
            </Field>

            <form.Field name='notes'>
              {(field) => (
                <Field>
                  <FieldLabel htmlFor='payment-proof-notes'>Catatan transfer (opsional)</FieldLabel>
                  <Textarea
                    id='payment-proof-notes'
                    name={field.name}
                    rows={2}
                    placeholder='Misal: transfer atas nama Dapur Umum Kasih via BRI'
                    value={field.state.value}
                    disabled={disabled || submitPaymentMutation.isPending}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </Field>
              )}
            </form.Field>
          </FieldGroup>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type='submit'
                size='lg'
                disabled={disabled || isSubmitting || submitPaymentMutation.isPending}
                className='w-full sm:w-auto sm:self-end'
              >
                {isSubmitting || submitPaymentMutation.isPending ? (
                  <Spinner data-icon='inline-start' />
                ) : (
                  <ImageUp data-icon='inline-start' aria-hidden='true' />
                )}
                <span>
                  {isSubmitting || submitPaymentMutation.isPending
                    ? 'Mengirim bukti...'
                    : isReupload
                      ? 'Kirim ulang bukti transfer'
                      : 'Kirim bukti transfer'}
                </span>
              </Button>
            )}
          </form.Subscribe>
        </form>
      </CardContent>
    </Card>
  )
}
