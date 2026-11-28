'use client'

import { RefreshCw, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'

interface PaymentRecoveryCardProps {
  providerOrderId: string
  isSyncing: boolean
  canResume: boolean
  onResume: () => void
  onSync: () => void
}

export function PaymentRecoveryCard({
  providerOrderId,
  isSyncing,
  canResume,
  onResume,
  onSync,
}: PaymentRecoveryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Lanjutkan sesi yang sama</CardTitle>
        <CardDescription>
          Jendela pembayaran ditutup atau koneksi terputus? Lanjutkan sesi aktif{' '}
          <span className='font-mono text-foreground'>{providerOrderId}</span> tanpa membuat pesanan
          baru.
        </CardDescription>
      </CardHeader>

      <CardContent className='flex flex-wrap items-center gap-3'>
        {canResume && (
          <Button type='button' variant='secondary' size='sm' onClick={onResume}>
            <RotateCcw data-icon='inline-start' aria-hidden='true' />
            <span>Buka ulang jendela bayar</span>
          </Button>
        )}
        <Button type='button' variant='outline' size='sm' disabled={isSyncing} onClick={onSync}>
          {isSyncing ? (
            <Spinner data-icon='inline-start' />
          ) : (
            <RefreshCw data-icon='inline-start' aria-hidden='true' />
          )}
          <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan status'}</span>
        </Button>
      </CardContent>
    </Card>
  )
}
