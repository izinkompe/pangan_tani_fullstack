'use client'

import Image from 'next/image'
import { CreditCard, MapPin, Phone, User as UserIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTimeId } from '@/lib/data/offer-detail-helpers'
import type { Order } from '@/types/api/orders'

interface OrderBuyerAddressCardProps {
  order: Order
}

export function OrderBuyerAddressCard({ order }: OrderBuyerAddressCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Alamat dan kontak pembeli</CardTitle>
        <CardDescription>Data penanggung jawab pengambilan dan alamat akun.</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-3 text-sm'>
        {(order.buyerContactName || order.buyerOrganization) && (
          <div className='flex items-start gap-2.5'>
            <UserIcon className='mt-0.5 size-4 shrink-0 text-muted-foreground' aria-hidden='true' />
            <div className='flex flex-col gap-0.5'>
              <span className='font-semibold text-foreground'>
                {order.buyerContactName || 'Pembeli PanganTani'}
              </span>
              {order.buyerOrganization && (
                <span className='text-muted-foreground'>{order.buyerOrganization}</span>
              )}
            </div>
          </div>
        )}

        {order.buyerContactPhone && (
          <div className='flex items-center gap-2.5'>
            <Phone className='size-4 shrink-0 text-muted-foreground' aria-hidden='true' />
            <span className='text-foreground tabular-nums'>{order.buyerContactPhone}</span>
          </div>
        )}

        <div className='flex items-start gap-2.5 pt-1'>
          <MapPin className='mt-0.5 size-4 shrink-0 text-muted-foreground' aria-hidden='true' />
          {order.buyerAddress ? (
            <div className='flex flex-col gap-0.5'>
              <span className='font-medium text-foreground'>{order.buyerAddress.label}</span>
              <span className='text-foreground'>{order.buyerAddress.fullAddress}</span>
              <span className='text-xs text-muted-foreground'>{order.buyerAddress.areaName}</span>
            </div>
          ) : (
            <span className='text-muted-foreground'>Alamat pembeli belum dicantumkan.</span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

interface OrderHistoricalPaymentCardProps {
  bankName: string
  accountNumber: string
  accountHolderName: string
  paymentSubmittedAt?: string | null
  paymentNotes?: string | null
  safeProofUrl: string | null
}

export function OrderHistoricalPaymentCard({
  bankName,
  accountNumber,
  accountHolderName,
  paymentSubmittedAt,
  paymentNotes,
  safeProofUrl,
}: OrderHistoricalPaymentCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pembayaran historis</CardTitle>
      </CardHeader>
      <CardContent className='flex flex-col gap-4 text-sm'>
        <div className='flex items-start gap-2.5'>
          <CreditCard className='mt-0.5 size-4 shrink-0 text-muted-foreground' aria-hidden='true' />
          <div className='flex flex-col gap-0.5'>
            <span className='font-semibold text-foreground'>Transfer Bank Manual ({bankName})</span>
            <span className='font-mono text-foreground tabular-nums'>
              {accountNumber} · {accountHolderName}
            </span>
          </div>
        </div>

        {paymentSubmittedAt && (
          <p className='text-xs text-muted-foreground tabular-nums'>
            Bukti dikirim pada {formatDateTimeId(paymentSubmittedAt)}
          </p>
        )}

        {paymentNotes && (
          <p className='rounded-lg bg-muted/40 px-3 py-2 text-foreground'>
            Catatan: {paymentNotes}
          </p>
        )}

        {safeProofUrl && (
          <div className='overflow-hidden rounded-lg border border-border bg-muted/20 p-2'>
            <Image
              src={safeProofUrl}
              alt='Bukti transfer pesanan'
              width={640}
              height={360}
              unoptimized
              className='max-h-64 w-full object-contain'
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
