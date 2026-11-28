'use client'

import { useId, useState } from 'react'
import Image from 'next/image'
import { AlertCircle, CheckCircle2, FileWarning, ShieldAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useAdminFarmerDocuments, useVerifyAdminFarmer } from '@/hooks/api/use-admin'
import type { AdminFarmerItem, FarmerVerificationStatus } from '@/types/api/admin'

interface VerificationDocumentPreviewProps {
  farmer: AdminFarmerItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const STATUS_LABEL: Record<FarmerVerificationStatus, string> = {
  pending: 'Menunggu',
  under_review: 'Sedang Ditinjau',
  revision_needed: 'Perlu Revisi',
  approved: 'Disetujui',
  rejected: 'Ditolak',
}

export function VerificationDocumentPreview({
  farmer,
  open,
  onOpenChange,
}: VerificationDocumentPreviewProps) {
  const {
    data: documents,
    isLoading: docsLoading,
    isError: docsError,
  } = useAdminFarmerDocuments(farmer?.id ?? null, open)
  const verifyFarmer = useVerifyAdminFarmer()

  const [reviewNotes, setReviewNotes] = useState(farmer?.reviewNotes ?? '')
  const [identityReviewNote, setIdentityReviewNote] = useState(farmer?.identityReviewNote ?? '')
  const [farmReviewNote, setFarmReviewNote] = useState(farmer?.farmReviewNote ?? '')
  const [profileReviewNote, setProfileReviewNote] = useState(farmer?.profileReviewNote ?? '')
  const [noteError, setNoteError] = useState<string | null>(null)
  const [confirmDecision, setConfirmDecision] = useState<'approved' | 'rejected' | null>(null)
  const noteErrorId = useId()

  function hasAnyNote(): boolean {
    return Boolean(
      reviewNotes.trim() ||
      identityReviewNote.trim() ||
      farmReviewNote.trim() ||
      profileReviewNote.trim()
    )
  }

  async function submitDecision(
    status: 'under_review' | 'approved' | 'revision_needed' | 'rejected'
  ) {
    if (!farmer) return
    if ((status === 'revision_needed' || status === 'rejected') && !hasAnyNote()) {
      setNoteError('Isi minimal satu catatan peninjauan sebelum meminta revisi atau menolak.')
      return
    }
    setNoteError(null)

    try {
      await verifyFarmer.mutateAsync({
        farmerId: farmer.id,
        body: {
          isVerifiedFarmer: status === 'approved',
          status,
          reviewNotes: reviewNotes.trim() || undefined,
          identityReviewNote: identityReviewNote.trim() || undefined,
          farmReviewNote: farmReviewNote.trim() || undefined,
          profileReviewNote: profileReviewNote.trim() || undefined,
        },
      })
      toast.success(
        'Status verifikasi diperbarui',
        `Pengajuan ${farmer.name} kini ${STATUS_LABEL[status]}.`
      )
      setConfirmDecision(null)
      onOpenChange(false)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal memperbarui status verifikasi.'
      toast.error('Gagal menyimpan keputusan', message)
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side='right' className='w-full sm:max-w-xl'>
          <SheetHeader>
            <div className='flex flex-wrap items-center gap-2'>
              <SheetTitle>{farmer?.organization || farmer?.name || 'Tinjau Verifikasi'}</SheetTitle>
              {farmer && (
                <Badge variant={farmer.isVerifiedFarmer ? 'default' : 'secondary'}>
                  {STATUS_LABEL[farmer.verificationStatus]}
                </Badge>
              )}
            </div>
            <SheetDescription>
              Akses dokumen privat berumur 120 detik dan tercatat di audit log.
            </SheetDescription>
          </SheetHeader>

          {farmer && (
            <div className='flex flex-col gap-5 p-4'>
              <div className='grid grid-cols-1 gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-2'>
                <div>
                  <p className='text-muted-foreground'>Nama Pemilik</p>
                  <p className='font-medium text-foreground'>{farmer.name}</p>
                </div>
                <div>
                  <p className='text-muted-foreground'>Wilayah Usaha</p>
                  <p className='font-medium text-foreground'>{farmer.areaName || '-'}</p>
                </div>
                <div>
                  <p className='text-muted-foreground'>NIK Ter-masking</p>
                  <p className='font-mono font-medium text-foreground'>
                    {documents?.maskedIdCardNumber ?? '••••'}
                  </p>
                </div>
                <div>
                  <p className='text-muted-foreground'>Rekening Penerima</p>
                  <p className='font-mono font-medium text-foreground'>
                    {farmer.bankName
                      ? `${farmer.bankName} ${farmer.maskedAccountNumber ?? ''}`
                      : '-'}
                  </p>
                </div>
              </div>

              <div className='flex flex-col gap-3'>
                <h3 className='text-sm font-semibold text-foreground'>Dokumen Verifikasi Privat</h3>
                {docsLoading ? (
                  <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                    <Skeleton className='h-40 w-full' />
                    <Skeleton className='h-40 w-full' />
                  </div>
                ) : docsError ? (
                  <Alert variant='destructive'>
                    <AlertCircle />
                    <AlertDescription>
                      Dokumen verifikasi belum tersedia atau gagal memuat signed URL privat.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                    <div className='flex flex-col gap-1.5 rounded-lg border border-border p-2'>
                      <span className='text-meta font-medium text-muted-foreground'>Foto KTP</span>
                      {documents?.identityDocumentUrl ? (
                        <div className='relative aspect-video w-full overflow-hidden rounded-md'>
                          <Image
                            src={documents.identityDocumentUrl}
                            alt={`KTP ${farmer.name}`}
                            fill
                            unoptimized
                            sizes='(max-width: 640px) 100vw, 260px'
                            className='object-cover'
                          />
                        </div>
                      ) : (
                        <div className='flex aspect-video items-center justify-center rounded-md bg-muted text-meta text-muted-foreground'>
                          Pratinjau belum tersedia
                        </div>
                      )}
                    </div>
                    <div className='flex flex-col gap-1.5 rounded-lg border border-border p-2'>
                      <span className='text-meta font-medium text-muted-foreground'>
                        Foto Kebun
                      </span>
                      {documents?.farmPhotoUrl ? (
                        <div className='relative aspect-video w-full overflow-hidden rounded-md'>
                          <Image
                            src={documents.farmPhotoUrl}
                            alt={`Kebun ${farmer.name}`}
                            fill
                            unoptimized
                            sizes='(max-width: 640px) 100vw, 260px'
                            className='object-cover'
                          />
                        </div>
                      ) : (
                        <div className='flex aspect-video items-center justify-center rounded-md bg-muted text-meta text-muted-foreground'>
                          Pratinjau belum tersedia
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              <FieldGroup>
                <Field data-invalid={Boolean(noteError) || undefined}>
                  <FieldLabel htmlFor='identity-review-note'>Catatan Identitas / KTP</FieldLabel>
                  <Textarea
                    id='identity-review-note'
                    rows={2}
                    placeholder='Contoh: Foto KTP buram pada bagian NIK'
                    value={identityReviewNote}
                    aria-invalid={Boolean(noteError)}
                    aria-describedby={noteError ? noteErrorId : undefined}
                    onChange={(event) => {
                      setIdentityReviewNote(event.target.value)
                      if (noteError) setNoteError(null)
                    }}
                  />
                </Field>

                <Field data-invalid={Boolean(noteError) || undefined}>
                  <FieldLabel htmlFor='farm-review-note'>Catatan Foto & Lokasi Kebun</FieldLabel>
                  <Textarea
                    id='farm-review-note'
                    rows={2}
                    placeholder='Contoh: Foto kebun perlu menampilkan area panen aktual'
                    value={farmReviewNote}
                    aria-invalid={Boolean(noteError)}
                    aria-describedby={noteError ? noteErrorId : undefined}
                    onChange={(event) => {
                      setFarmReviewNote(event.target.value)
                      if (noteError) setNoteError(null)
                    }}
                  />
                </Field>

                <Field data-invalid={Boolean(noteError) || undefined}>
                  <FieldLabel htmlFor='profile-review-note'>
                    Catatan Profil Usaha & Rekening
                  </FieldLabel>
                  <Textarea
                    id='profile-review-note'
                    rows={2}
                    placeholder='Contoh: Nama pemilik rekening belum sesuai nama usaha'
                    value={profileReviewNote}
                    aria-invalid={Boolean(noteError)}
                    aria-describedby={noteError ? noteErrorId : undefined}
                    onChange={(event) => {
                      setProfileReviewNote(event.target.value)
                      if (noteError) setNoteError(null)
                    }}
                  />
                </Field>

                <Field data-invalid={Boolean(noteError) || undefined}>
                  <FieldLabel htmlFor='general-review-note'>Ringkasan Keputusan</FieldLabel>
                  <Textarea
                    id='general-review-note'
                    rows={2}
                    placeholder='Catatan umum untuk petani'
                    value={reviewNotes}
                    aria-invalid={Boolean(noteError)}
                    aria-describedby={noteError ? noteErrorId : undefined}
                    onChange={(event) => {
                      setReviewNotes(event.target.value)
                      if (noteError) setNoteError(null)
                    }}
                  />
                  {noteError && (
                    <FieldDescription id={noteErrorId} className='text-destructive'>
                      {noteError}
                    </FieldDescription>
                  )}
                </Field>
              </FieldGroup>
            </div>
          )}

          <SheetFooter className='border-t border-border bg-popover sm:flex-row sm:flex-wrap sm:justify-between'>
            <Button
              variant='outline'
              className='min-h-11 w-full sm:w-auto'
              disabled={verifyFarmer.isPending}
              onClick={() => submitDecision('under_review')}
            >
              Tandai ditinjau
            </Button>
            <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap'>
              <Button
                variant='outline'
                className='min-h-11 w-full sm:w-auto'
                disabled={verifyFarmer.isPending}
                onClick={() => submitDecision('revision_needed')}
              >
                <FileWarning data-icon='inline-start' />
                Minta revisi
              </Button>
              <Button
                variant='destructive'
                className='min-h-11 w-full sm:w-auto'
                disabled={verifyFarmer.isPending}
                onClick={() => {
                  if (!hasAnyNote()) {
                    setNoteError('Isi minimal satu catatan peninjauan sebelum menolak pengajuan.')
                    return
                  }
                  setConfirmDecision('rejected')
                }}
              >
                <ShieldAlert data-icon='inline-start' />
                Tolak pengajuan
              </Button>
              <Button
                className='min-h-11 w-full sm:w-auto'
                disabled={verifyFarmer.isPending}
                onClick={() => setConfirmDecision('approved')}
              >
                {verifyFarmer.isPending ? (
                  <Spinner data-icon='inline-start' />
                ) : (
                  <CheckCircle2 data-icon='inline-start' />
                )}
                Setujui verifikasi
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={confirmDecision !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConfirmDecision(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDecision === 'approved'
                ? 'Setujui verifikasi petani?'
                : 'Tolak pengajuan verifikasi?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDecision === 'approved'
                ? `Petani ${farmer?.name ?? ''} akan mendapatkan hak menerbitkan penawaran di Pasar Panen.`
                : `Pengajuan ${farmer?.name ?? ''} akan ditolak dan catatan peninjauan akan dikirimkan ke akun petani.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={verifyFarmer.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant={confirmDecision === 'rejected' ? 'destructive' : 'default'}
              disabled={verifyFarmer.isPending}
              onClick={() => {
                if (confirmDecision) {
                  void submitDecision(confirmDecision)
                }
              }}
            >
              {verifyFarmer.isPending && <Spinner data-icon='inline-start' />}
              {confirmDecision === 'approved' ? 'Ya, setujui' : 'Ya, tolak'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
