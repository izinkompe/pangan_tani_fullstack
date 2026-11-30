'use client'

import { useEffect, useRef, useState } from 'react'
import { Clock } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { getPaymentCountdownState } from '@/lib/data/checkout-helpers'
import { formatDateTimeId } from '@/lib/data/offer-detail-helpers'
import { cn } from '@/lib/utils'

interface PaymentCountdownProps {
  paymentDeadline: string
  onExpired?: () => void
}

export function PaymentCountdown({ paymentDeadline, onExpired }: PaymentCountdownProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now())
  const expiredNotifiedRef = useRef(false)

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => clearInterval(intervalId)
  }, [])

  const countdown = getPaymentCountdownState(paymentDeadline, nowMs)

  useEffect(() => {
    if (countdown.isExpired && !expiredNotifiedRef.current) {
      expiredNotifiedRef.current = true
      onExpired?.()
    }
  }, [countdown.isExpired, onExpired])

  if (countdown.isExpired) {
    return null
  }

  return (
    <Alert
      className={cn(countdown.isUrgent && 'border-destructive/40 bg-destructive/5 text-foreground')}
    >
      <Clock aria-hidden='true' />
      <AlertTitle>
        Batas waktu pembayaran: <span className='tabular-nums'>{countdown.label}</span>
      </AlertTitle>
      <AlertDescription>
        Selesaikan pembayaran sebelum {formatDateTimeId(paymentDeadline)}. Stok dilepas otomatis
        bila tenggat berakhir tanpa pembayaran terverifikasi.
      </AlertDescription>
    </Alert>
  )
}
