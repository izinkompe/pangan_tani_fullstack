'use client'

import Link from 'next/link'
import { AlertCircle, CheckCircle2, Clock, RefreshCw, ShieldAlert, XCircle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import type { PaymentAttemptStatus } from '@/types/api/payments'

interface PaymentStatusCardProps {
  orderId: string
  attemptStatus: PaymentAttemptStatus | null | undefined
  providerOrderId?: string | null
  method?: string | null
  isSyncing: boolean
  isExpired: boolean
  anomalyReason?: string | null
  onSyncStatus: () => void
}

function resolveStatusConfig(
  attemptStatus: PaymentAttemptStatus | null | undefined,
  isExpired: boolean,
  isSyncing: boolean
): {
  badgeLabel: string
  badgeVariant: 'default' | 'secondary' | 'destructive' | 'outline'
  title: string
  description: string
  tone: 'neutral' | 'success' | 'warning' | 'danger'
} {
  if (isSyncing) {
    return {
      badgeLabel: 'Memeriksa status',
      badgeVariant: 'secondary',
      title: 'Memverifikasi pembayaran dengan server',
      description:
        'Kami sedang mengambil status resmi dari Midtrans. Jangan melakukan pembayaran kedua.',
      tone: 'neutral',
    }
  }

  if (attemptStatus === 'paid') {
    return {
      badgeLabel: 'Lunas',
      badgeVariant: 'default',
      title: 'Pembayaran berhasil terverifikasi',
      description: 'Pesanan Anda sedang diteruskan ke petani untuk disiapkan.',
      tone: 'success',
    }
  }

  if (attemptStatus === 'anomaly') {
    return {
      badgeLabel: 'Dalam peninjauan',
      badgeVariant: 'destructive',
      title: 'Status pembayaran memerlukan pemeriksaan',
      description:
        'Transaksi tercatat perlu peninjauan atau konfirmasi ulang dari penyedia pembayaran. Jangan melakukan pembayaran ganda.',
      tone: 'warning',
    }
  }

  if (attemptStatus === 'failed') {
    return {
      badgeLabel: 'Gagal',
      badgeVariant: 'destructive',
      title: 'Percobaan pembayaran ditolak atau gagal',
      description:
        'Anda dapat memulai sesi pembayaran baru selama reservasi dan batas waktu masih aktif.',
      tone: 'danger',
    }
  }

  if (attemptStatus === 'expired' || isExpired) {
    return {
      badgeLabel: 'Kedaluwarsa',
      badgeVariant: 'destructive',
      title: 'Sesi atau tenggat pembayaran berakhir',
      description:
        'Waktu pembayaran telah habis sehingga reservasi stok dilepas kembali ke penawaran.',
      tone: 'danger',
    }
  }

  if (attemptStatus === 'pending') {
    return {
      badgeLabel: 'Menunggu pembayaran',
      badgeVariant: 'secondary',
      title: 'Sesi pembayaran aktif',
      description:
        'Lanjutkan pembayaran pada jendela Midtrans Snap atau periksa status bila Anda sudah menyelesaikan transaksi.',
      tone: 'neutral',
    }
  }

  return {
    badgeLabel: 'Belum dibayar',
    badgeVariant: 'outline',
    title: 'Siap melakukan pembayaran',
    description:
      'Klik tombol bayar untuk membuka jendela pembayaran Midtrans Snap dan memilih metode yang tersedia.',
    tone: 'neutral',
  }
}

export function PaymentStatusCard({
  orderId,
  attemptStatus,
  providerOrderId,
  method,
  isSyncing,
  isExpired,
  anomalyReason,
  onSyncStatus,
}: PaymentStatusCardProps) {
  const config = resolveStatusConfig(attemptStatus, isExpired, isSyncing)

  return (
    <Card>
      <CardHeader className='flex flex-row flex-wrap items-start justify-between gap-3'>
        <div className='flex flex-col gap-1'>
          <CardTitle>Status pembayaran</CardTitle>
          <CardDescription>
            Status resmi disinkronkan dari server PanganTani dan Midtrans.
          </CardDescription>
        </div>
        <Badge variant={config.badgeVariant}>{config.badgeLabel}</Badge>
      </CardHeader>

      <CardContent className='flex flex-col gap-4'>
        <Alert variant={config.tone === 'danger' ? 'destructive' : 'default'}>
          {isSyncing ? (
            <Spinner aria-hidden='true' />
          ) : config.tone === 'success' ? (
            <CheckCircle2 aria-hidden='true' />
          ) : config.tone === 'warning' ? (
            <ShieldAlert aria-hidden='true' />
          ) : config.tone === 'danger' ? (
            <XCircle aria-hidden='true' />
          ) : attemptStatus === 'pending' ? (
            <Clock aria-hidden='true' />
          ) : (
            <AlertCircle aria-hidden='true' />
          )}
          <AlertTitle>{config.title}</AlertTitle>
          <AlertDescription className='flex flex-col gap-2'>
            <span>{anomalyReason || config.description}</span>
            {(providerOrderId || method) && (
              <span className='text-xs text-muted-foreground'>
                {providerOrderId ? `Referensi: ${providerOrderId}` : ''}
                {providerOrderId && method ? ' · ' : ''}
                {method ? `Kanal: ${method.toUpperCase()}` : ''}
              </span>
            )}
          </AlertDescription>
        </Alert>

        <div className='flex flex-wrap items-center gap-2'>
          {attemptStatus !== 'paid' && !isExpired && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={isSyncing}
              onClick={onSyncStatus}
            >
              {isSyncing ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <RefreshCw data-icon='inline-start' aria-hidden='true' />
              )}
              <span>{isSyncing ? 'Memeriksa...' : 'Periksa status pembayaran'}</span>
            </Button>
          )}

          {(attemptStatus === 'expired' || isExpired || attemptStatus === 'paid') && (
            <Button
              size='sm'
              variant='outline'
              nativeButton={false}
              render={<Link href={`/pesanan/${orderId}`} />}
            >
              Lihat detail pesanan
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
