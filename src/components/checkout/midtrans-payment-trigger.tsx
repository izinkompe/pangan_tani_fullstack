'use client'

import { useEffect, useState } from 'react'
import { CreditCard, ExternalLink, Info } from 'lucide-react'
import { formatPlainRupiah } from '@/components/home/offer-card-helpers'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { useCreatePaymentSession } from '@/hooks/api/use-payments'
import { env } from '@/lib/env'
import type { PaymentAttemptStatus } from '@/types/api/payments'

interface MidtransSnapCallbacks {
  onSuccess?: () => void
  onPending?: () => void
  onError?: () => void
  onClose?: () => void
}

declare global {
  interface Window {
    snap?: {
      pay: (token: string, callbacks?: MidtransSnapCallbacks) => void
    }
  }
}

interface MidtransPaymentTriggerProps {
  orderId: string
  amount: number
  attemptStatus: PaymentAttemptStatus | null | undefined
  existingSnapToken?: string | null
  existingRedirectUrl?: string | null
  disabled: boolean
  onAfterSnapCallback: () => void
}

export function MidtransPaymentTrigger({
  orderId,
  amount,
  attemptStatus,
  existingSnapToken,
  existingRedirectUrl,
  disabled,
  onAfterSnapCallback,
}: MidtransPaymentTriggerProps) {
  const createSessionMutation = useCreatePaymentSession(orderId)
  const [snapReady, setSnapReady] = useState(
    () => typeof window !== 'undefined' && Boolean(window.snap)
  )
  const [snapMessage, setSnapMessage] = useState<string | null>(null)
  const [redirectFallbackUrl, setRedirectFallbackUrl] = useState<string | null>(
    existingRedirectUrl ?? null
  )

  const clientKey = env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY
  const snapScriptUrl = env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js'

  useEffect(() => {
    if (!clientKey || typeof document === 'undefined' || window.snap) {
      return
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${snapScriptUrl}"]`
    )
    if (existingScript) {
      const handleLoad = () => setSnapReady(true)
      existingScript.addEventListener('load', handleLoad)
      return () => existingScript.removeEventListener('load', handleLoad)
    }

    const script = document.createElement('script')
    script.src = snapScriptUrl
    script.setAttribute('data-client-key', clientKey)
    script.async = true
    script.onload = () => setSnapReady(true)
    script.onerror = () => setSnapReady(false)
    document.body.appendChild(script)

    return () => {
      script.onload = null
      script.onerror = null
    }
  }, [clientKey, snapScriptUrl])

  const isReviewBlocked = attemptStatus === 'anomaly' || attemptStatus === 'paid'
  const isResuming = attemptStatus === 'pending' && Boolean(existingSnapToken)

  async function handleStartPayment() {
    if (disabled || isReviewBlocked) return
    setSnapMessage(null)

    try {
      const session = await createSessionMutation.mutateAsync()
      if (session.snapRedirectUrl) {
        setRedirectFallbackUrl(session.snapRedirectUrl)
      }

      if (session.isSimulated) {
        setSnapMessage(
          'Mode simulasi Sandbox aktif (kunci Midtrans belum dikonfigurasi). Sesi pembayaran dibuat di server; gunakan tombol Periksa status pembayaran untuk sinkronisasi.'
        )
        onAfterSnapCallback()
        return
      }

      if (window.snap && snapReady) {
        window.snap.pay(session.snapToken, {
          onSuccess: () => onAfterSnapCallback(),
          onPending: () => onAfterSnapCallback(),
          onError: () => onAfterSnapCallback(),
          onClose: () => onAfterSnapCallback(),
        })
        return
      }

      if (session.snapRedirectUrl) {
        window.open(session.snapRedirectUrl, '_blank', 'noopener,noreferrer')
        onAfterSnapCallback()
        return
      }

      setSnapMessage(
        'Jendela Snap belum siap. Muat ulang halaman atau gunakan tombol Periksa status pembayaran.'
      )
    } catch {
      // Handled by createSessionMutation.error
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pembayaran Midtrans Snap</CardTitle>
        <CardDescription>
          Bayar aman melalui kanal yang tersedia di Midtrans Snap. Nominal dikunci sesuai tagihan
          pesanan.
        </CardDescription>
      </CardHeader>

      <CardContent className='flex flex-col gap-4'>
        {createSessionMutation.isError && (
          <Alert variant='destructive'>
            <AlertTitle>Gagal memulai sesi pembayaran</AlertTitle>
            <AlertDescription>{createSessionMutation.error.message}</AlertDescription>
          </Alert>
        )}

        {snapMessage && (
          <Alert>
            <Info aria-hidden='true' />
            <AlertDescription>{snapMessage}</AlertDescription>
          </Alert>
        )}

        <div className='flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex flex-col gap-0.5'>
            <span className='text-xs font-medium text-muted-foreground'>Total tagihan</span>
            <span className='text-xl font-bold text-primary tabular-nums'>
              {formatPlainRupiah(amount)}
            </span>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Button
              type='button'
              size='lg'
              disabled={disabled || isReviewBlocked || createSessionMutation.isPending}
              onClick={() => void handleStartPayment()}
              className='w-full sm:w-auto'
            >
              {createSessionMutation.isPending ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <CreditCard data-icon='inline-start' aria-hidden='true' />
              )}
              <span>
                {createSessionMutation.isPending
                  ? 'Menyiapkan Snap...'
                  : isResuming
                    ? `Lanjutkan bayar ${formatPlainRupiah(amount)}`
                    : `Bayar ${formatPlainRupiah(amount)}`}
              </span>
            </Button>

            {redirectFallbackUrl && !disabled && !isReviewBlocked && (
              <Button
                type='button'
                variant='outline'
                size='lg'
                nativeButton={false}
                render={<a href={redirectFallbackUrl} target='_blank' rel='noopener noreferrer' />}
              >
                <ExternalLink data-icon='inline-start' aria-hidden='true' />
                <span>Buka halaman Snap</span>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
