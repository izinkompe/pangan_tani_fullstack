'use client'

import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { AlertCircle, ImagePlus, MessageSquare } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { Upload, UploadTrigger } from '@/components/ui/upload'
import { useReplyFarmerComplaint } from '@/hooks/api/use-farmer'
import { uploadImageToR2 } from '@/lib/api/upload-image'
import {
  ALLOWED_DOCUMENT_IMAGE_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_IMAGE_UPLOAD_MB,
  validateImageFile,
} from '@/lib/validation/file-upload'
import type { Complaint } from '@/types/api/complaints'

export function ComplaintClarificationCard({
  complaint,
  onSuccess,
}: {
  complaint: Complaint
  onSuccess: (msg: string) => void
}) {
  const replyMutation = useReplyFarmerComplaint(complaint.id)
  const [attachments, setAttachments] = useState<string[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      message: '',
    },
    onSubmit: async ({ value }) => {
      const trimmed = value.message.trim()
      if (!trimmed) return
      await replyMutation.mutateAsync({
        message: trimmed,
        attachments: attachments.length > 0 ? attachments : undefined,
      })
      form.reset()
      setAttachments([])
      toast.success('Tanggapan klarifikasi berhasil dikirim.')
      onSuccess('Tanggapan klarifikasi berhasil dikirim.')
    },
  })

  async function handleSelectedFiles(files: File[]) {
    setFileError(null)
    if (files.length === 0) return
    if (attachments.length + files.length > 3) {
      setFileError('Maksimal 3 foto bukti timbangan atau kondisi barang.')
      return
    }

    setIsUploading(true)
    const uploadedKeys: string[] = []
    try {
      for (const file of files) {
        const validationError = validateImageFile(file, {
          allowedTypes: ALLOWED_DOCUMENT_IMAGE_MIME_TYPES,
          formatMessage: 'Format foto harus JPG atau PNG.',
          maxSizeMessage: `Ukuran foto maksimal ${MAX_IMAGE_UPLOAD_MB} MB.`,
        })
        if (validationError) {
          setFileError(validationError)
          continue
        }
        const uploaded = await uploadImageToR2(file, 'complaint_attachment')
        uploadedKeys.push(uploaded.objectKey)
      }
      if (uploadedKeys.length > 0) {
        setAttachments((prev) => [...prev, ...uploadedKeys].slice(0, 3))
      }
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Gagal mengunggah bukti foto.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Card size='sm' className='bg-muted/20'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-base'>
          <MessageSquare className='icon-sm text-primary' aria-hidden='true' />
          <span>Klarifikasi &amp; bukti timbangan</span>
        </CardTitle>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        <p className='text-sm text-foreground'>{complaint.description}</p>

        {complaint.adminResolution && (
          <Alert>
            <AlertDescription>
              <strong>Keputusan Admin:</strong> {complaint.adminResolution}
            </AlertDescription>
          </Alert>
        )}

        {!!complaint.clarificationMessages?.length && (
          <ul className='flex flex-col gap-2'>
            {complaint.clarificationMessages.map((msg) => (
              <li key={msg.id}>
                <Card size='sm'>
                  <CardContent className='text-sm'>
                    <div className='flex items-center justify-between gap-2'>
                      <span className='font-semibold text-foreground'>{msg.senderName}</span>
                      <span className='text-meta text-muted-foreground'>
                        {new Date(msg.createdAt).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <p className='pt-1 text-foreground'>{msg.message}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}

        {['open', 'in_investigation'].includes(complaint.status) && (
          <form
            noValidate
            className='flex flex-col gap-3'
            onSubmit={(event) => {
              event.preventDefault()
              event.stopPropagation()
              void form.handleSubmit()
            }}
          >
            {(replyMutation.isError || fileError) && (
              <Alert variant='destructive'>
                <AlertCircle />
                <AlertDescription>{replyMutation.error?.message ?? fileError}</AlertDescription>
              </Alert>
            )}

            <form.Field name='message'>
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={`clarification-message-${complaint.id}`}>
                    Tanggapan petani
                  </FieldLabel>
                  <Textarea
                    id={`clarification-message-${complaint.id}`}
                    rows={2}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder='Jelaskan kronologi penimbangan atau kondisi barang'
                    maxLength={2000}
                  />
                </Field>
              )}
            </form.Field>

            <Field>
              <FieldLabel htmlFor={`clarification-files-${complaint.id}`}>
                Foto bukti timbangan (opsional)
              </FieldLabel>
              <Upload
                autoUpload={false}
                accept={[...ALLOWED_DOCUMENT_IMAGE_MIME_TYPES]}
                maxSize={MAX_IMAGE_UPLOAD_BYTES}
                maxFiles={3}
                onAdd={(items) => void handleSelectedFiles(items.map((item) => item.file))}
                onReject={(item) => void handleSelectedFiles([item.file])}
                className='w-auto'
              >
                <div className='flex flex-wrap items-center gap-2'>
                  <UploadTrigger
                    id={`clarification-files-${complaint.id}`}
                    variant='outline'
                    size='sm'
                    disabled={isUploading}
                  >
                    <ImagePlus data-icon='inline-start' aria-hidden='true' />
                    <span>
                      {isUploading ? 'Mengunggah...' : `Unggah JPG/PNG (${attachments.length}/3)`}
                    </span>
                  </UploadTrigger>
                </div>
              </Upload>
              <FieldDescription>
                Maksimal 3 foto ke penyimpanan privat, ukuran per berkas {MAX_IMAGE_UPLOAD_MB} MB.
              </FieldDescription>
            </Field>

            <div className='flex justify-end'>
              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                  <Button
                    type='submit'
                    size='sm'
                    disabled={isSubmitting || replyMutation.isPending || isUploading}
                  >
                    {(isSubmitting || replyMutation.isPending) && (
                      <Spinner data-icon='inline-start' />
                    )}
                    <span>Kirim klarifikasi</span>
                  </Button>
                )}
              </form.Subscribe>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
