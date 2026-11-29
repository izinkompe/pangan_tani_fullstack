'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, Clock, FileCheck2, ShieldAlert, Upload } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { useReviseFarmerVerification } from '@/hooks/api/use-farmer-verification'
import { uploadImageToR2 } from '@/lib/api/upload-image'
import { formatDate } from '@/lib/format'
import type { FarmerVerificationDetail } from '@/lib/server/farmers/farmer-verification.dto'
import {
  ALLOWED_DOCUMENT_IMAGE_MIME_TYPES,
  DOCUMENT_IMAGE_ACCEPT,
  MAX_IMAGE_UPLOAD_MB,
  validateImageFile,
} from '@/lib/validation/file-upload'

const STATUS_CONFIG: Record<
  FarmerVerificationDetail['status'],
  {
    label: string
    variant: 'default' | 'secondary' | 'destructive' | 'outline'
    description: string
  }
> = {
  pending: {
    label: 'Menunggu Peninjauan',
    variant: 'secondary',
    description: 'Berkas pendaftaran Anda sudah masuk antrean peninjauan tim Admin.',
  },
  under_review: {
    label: 'Sedang Ditinjau',
    variant: 'secondary',
    description: 'Admin sedang memeriksa berkas identitas dan dokumen kebun Anda.',
  },
  revision_needed: {
    label: 'Perlu Revisi Berkas',
    variant: 'destructive',
    description:
      'Mohon perbaiki bagian yang ditandai Admin di bawah ini agar verifikasi dapat dilanjutkan.',
  },
  approved: {
    label: 'Terverifikasi',
    variant: 'default',
    description:
      'Akun petani Anda telah disetujui. Anda dapat menerbitkan penawaran dan menanggapi Papan Kebutuhan.',
  },
  rejected: {
    label: 'Ditolak',
    variant: 'destructive',
    description:
      'Pengajuan sebelumnya ditolak. Anda dapat memperbarui NIK atau mengunggah ulang berkas untuk ditinjau kembali.',
  },
}

export function getVerificationStepIndex(status: FarmerVerificationDetail['status']): number {
  if (status === 'approved') return 3
  if (status === 'under_review' || status === 'revision_needed' || status === 'rejected') return 2
  return 1
}

export function FarmerVerificationProgress({ detail }: { detail: FarmerVerificationDetail }) {
  const reviseMutation = useReviseFarmerVerification()
  const [idCardNumber, setIdCardNumber] = useState('')
  const [nikError, setNikError] = useState<string | null>(null)
  const [identityKey, setIdentityKey] = useState<string | undefined>(undefined)
  const [farmKey, setFarmKey] = useState<string | undefined>(undefined)
  const [uploadingField, setUploadingField] = useState<'identity' | 'farm' | null>(null)
  const [showEarlyRevision, setShowEarlyRevision] = useState(false)

  const config = STATUS_CONFIG[detail.status]
  const currentStep = getVerificationStepIndex(detail.status)
  const needsRevision = detail.status === 'revision_needed' || detail.status === 'rejected'
  const canRevise = needsRevision || (detail.status !== 'approved' && showEarlyRevision)

  async function handleUploadDocument(file: File | undefined, target: 'identity' | 'farm') {
    if (!file) return
    const validationError = validateImageFile(file, {
      allowedTypes: ALLOWED_DOCUMENT_IMAGE_MIME_TYPES,
      formatMessage: 'Format berkas harus JPG atau PNG',
      maxSizeMessage: `Ukuran berkas maksimal ${MAX_IMAGE_UPLOAD_MB} MB`,
    })
    if (validationError) {
      toast.error(validationError)
      return
    }

    setUploadingField(target)
    try {
      const purpose = target === 'identity' ? 'farmer_identity' : 'farmer_farm_doc'
      const result = await uploadImageToR2(file, purpose)
      if (target === 'identity') {
        setIdentityKey(result.objectKey)
        toast.success('Foto KTP baru berhasil diunggah, klik Kirim Revisi untuk menyimpan')
      } else {
        setFarmKey(result.objectKey)
        toast.success(
          'Foto dokumen kebun baru berhasil diunggah, klik Kirim Revisi untuk menyimpan'
        )
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah berkas')
    } finally {
      setUploadingField(null)
    }
  }

  async function handleSubmitRevision(event: React.FormEvent) {
    event.preventDefault()
    setNikError(null)

    const trimmedNik = idCardNumber.trim()
    if (trimmedNik && !/^\d{16}$/.test(trimmedNik)) {
      setNikError('NIK harus berisi tepat 16 angka')
      return
    }

    if (!trimmedNik && !identityKey && !farmKey) {
      toast.error('Ubah minimal satu data atau unggah ulang salah satu berkas sebelum mengirim')
      return
    }

    try {
      await reviseMutation.mutateAsync({
        idCardNumber: trimmedNik || undefined,
        identityObjectKey: identityKey,
        farmObjectKey: farmKey,
      })
      setIdCardNumber('')
      setIdentityKey(undefined)
      setFarmKey(undefined)
      toast.success('Revisi berkas berhasil dikirim untuk ditinjau Admin')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengirim revisi berkas')
    }
  }

  const steps = [
    { step: 1, label: 'Pengajuan Diterima', done: currentStep >= 1 },
    { step: 2, label: 'Peninjauan Admin', done: currentStep >= 2 },
    { step: 3, label: 'Akun Terverifikasi', done: currentStep >= 3 },
  ]

  return (
    <div className='flex flex-col gap-6'>
      <Card>
        <CardHeader className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
          <div className='flex flex-col gap-1'>
            <CardTitle>Status Verifikasi Petani</CardTitle>
            <CardDescription>{config.description}</CardDescription>
          </div>
          <Badge variant={config.variant}>{config.label}</Badge>
        </CardHeader>
        <CardContent className='flex flex-col gap-6'>
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
            {steps.map((item) => (
              <Card
                key={item.step}
                size='sm'
                className={item.done ? 'border-primary/40 bg-primary/5' : 'bg-muted/30'}
              >
                <CardContent className='flex items-center gap-3'>
                  {item.done ? (
                    <CheckCircle2 className='size-5 shrink-0 text-primary' aria-hidden='true' />
                  ) : (
                    <Clock className='size-5 shrink-0 text-muted-foreground' aria-hidden='true' />
                  )}
                  <div>
                    <p className='text-meta text-muted-foreground'>Tahap {item.step}</p>
                    <p className='text-sm font-medium'>{item.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {(detail.reviewNotes ||
            detail.identityReviewNote ||
            detail.farmReviewNote ||
            detail.profileReviewNote) && (
            <Alert variant={detail.status === 'approved' ? 'default' : 'destructive'}>
              <ShieldAlert aria-hidden='true' />
              <AlertTitle>Catatan Peninjauan Admin</AlertTitle>
              <AlertDescription className='mt-2 flex flex-col gap-1 text-sm'>
                {detail.reviewNotes && <p>{detail.reviewNotes}</p>}
                {detail.identityReviewNote && (
                  <p>
                    <strong>Identitas / KTP:</strong> {detail.identityReviewNote}
                  </p>
                )}
                {detail.farmReviewNote && (
                  <p>
                    <strong>Dokumen Kebun:</strong> {detail.farmReviewNote}
                  </p>
                )}
                {detail.profileReviewNote && (
                  <p>
                    <strong>Profil Usaha:</strong> {detail.profileReviewNote}
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
            <Card size='sm'>
              <CardContent className='flex flex-col gap-1'>
                <p className='text-meta text-muted-foreground'>NIK Terdaftar</p>
                <p className='font-mono text-sm font-medium'>{detail.maskedIdCardNumber}</p>
              </CardContent>
            </Card>
            <Card size='sm'>
              <CardContent className='flex flex-col gap-1'>
                <p className='text-meta text-muted-foreground'>Foto KTP</p>
                <div className='flex items-center gap-2 text-sm'>
                  <FileCheck2 className='icon-sm text-primary' aria-hidden='true' />
                  {detail.identityReadUrl ? (
                    <a
                      href={detail.identityReadUrl}
                      target='_blank'
                      rel='noreferrer'
                      className='font-medium text-primary underline underline-offset-4'
                    >
                      Lihat berkas (120 dtk)
                    </a>
                  ) : (
                    <span className='truncate text-muted-foreground'>Tersimpan aman</span>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card size='sm'>
              <CardContent className='flex flex-col gap-1'>
                <p className='text-meta text-muted-foreground'>Dokumen Kebun</p>
                <div className='flex items-center gap-2 text-sm'>
                  <FileCheck2 className='icon-sm text-primary' aria-hidden='true' />
                  {detail.farmReadUrl ? (
                    <a
                      href={detail.farmReadUrl}
                      target='_blank'
                      rel='noreferrer'
                      className='font-medium text-primary underline underline-offset-4'
                    >
                      Lihat berkas (120 dtk)
                    </a>
                  ) : (
                    <span className='truncate text-muted-foreground'>Tersimpan aman</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {detail.reviewedAt && (
            <p className='text-sm text-muted-foreground'>
              Terakhir ditinjau: {formatDate(detail.reviewedAt)}
            </p>
          )}

          {!needsRevision && (
            <Card size='sm' className='bg-muted/30'>
              <CardContent className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex flex-col gap-1 text-sm'>
                  <p className='font-medium text-foreground'>
                    {detail.status === 'approved'
                      ? 'Semua fitur penawaran dan Papan Kebutuhan sudah aktif.'
                      : 'Anda sudah bisa mengakses Dashboard sambil menunggu Admin.'}
                  </p>
                  <p className='text-muted-foreground'>
                    {detail.status === 'approved'
                      ? 'Mulai terbitkan penawaran panen atau tanggapi permintaan pembeli.'
                      : 'Anda dapat mengatur toko, menambah kebun, mencatat panen, dan menyimpan draf penawaran.'}
                  </p>
                </div>
                <div className='flex flex-wrap gap-2'>
                  <Button
                    variant='outline'
                    nativeButton={false}
                    render={<Link href='/dashboard' />}
                  >
                    Ke Ringkasan Dashboard
                  </Button>
                  {detail.status === 'approved' ? (
                    <Button nativeButton={false} render={<Link href='/dashboard/penawaran/baru' />}>
                      Terbitkan Penawaran
                    </Button>
                  ) : (
                    <Button
                      type='button'
                      variant='ghost'
                      onClick={() => setShowEarlyRevision((prev) => !prev)}
                    >
                      {showEarlyRevision ? 'Tutup Form Koreksi' : 'Koreksi Berkas'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {canRevise && (
        <Card>
          <CardHeader>
            <CardTitle>Revisi Parsial Berkas Verifikasi</CardTitle>
            <CardDescription>
              Anda hanya perlu memperbarui bagian yang bermasalah tanpa mengulang pendaftaran dari
              awal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitRevision} className='flex flex-col gap-4'>
              {reviseMutation.isError && (
                <Alert variant='destructive'>
                  <AlertCircle aria-hidden='true' />
                  <AlertDescription>{reviseMutation.error.message}</AlertDescription>
                </Alert>
              )}

              <FieldGroup>
                <Field data-invalid={Boolean(nikError) || undefined}>
                  <FieldLabel htmlFor='revision-nik'>Perbarui NIK (Opsional)</FieldLabel>
                  <Input
                    id='revision-nik'
                    inputMode='numeric'
                    maxLength={16}
                    value={idCardNumber}
                    onChange={(e) => setIdCardNumber(e.target.value)}
                    placeholder='Isi 16 digit NIK hanya jika perlu perbaikan'
                    className='h-11 max-w-md'
                  />
                  {nikError && <FieldError errors={[{ message: nikError }]} />}
                </Field>

                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                  <Field>
                    <FieldLabel htmlFor='revision-identity-file'>Unggah Ulang Foto KTP</FieldLabel>
                    <div className='flex items-center gap-3'>
                      <Input
                        id='revision-identity-file'
                        type='file'
                        accept={DOCUMENT_IMAGE_ACCEPT}
                        disabled={uploadingField !== null}
                        onChange={(e) => void handleUploadDocument(e.target.files?.[0], 'identity')}
                      />
                      {uploadingField === 'identity' && <Spinner className='shrink-0' />}
                    </div>
                    <FieldDescription>
                      {identityKey
                        ? 'Foto KTP baru siap dikirim.'
                        : `Format JPG/PNG, maksimal ${MAX_IMAGE_UPLOAD_MB} MB.`}
                    </FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor='revision-farm-file'>Unggah Ulang Foto Kebun</FieldLabel>
                    <div className='flex items-center gap-3'>
                      <Input
                        id='revision-farm-file'
                        type='file'
                        accept={DOCUMENT_IMAGE_ACCEPT}
                        disabled={uploadingField !== null}
                        onChange={(e) => void handleUploadDocument(e.target.files?.[0], 'farm')}
                      />
                      {uploadingField === 'farm' && <Spinner className='shrink-0' />}
                    </div>
                    <FieldDescription>
                      {farmKey
                        ? 'Foto dokumen kebun baru siap dikirim.'
                        : `Format JPG/PNG, maksimal ${MAX_IMAGE_UPLOAD_MB} MB.`}
                    </FieldDescription>
                  </Field>
                </div>
              </FieldGroup>

              <div className='flex justify-end'>
                <Button
                  type='submit'
                  disabled={reviseMutation.isPending || uploadingField !== null}
                  className='min-h-11'
                >
                  {reviseMutation.isPending ? (
                    <Spinner data-icon='inline-start' />
                  ) : (
                    <Upload data-icon='inline-start' aria-hidden='true' />
                  )}
                  <span>Kirim Revisi Berkas</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
