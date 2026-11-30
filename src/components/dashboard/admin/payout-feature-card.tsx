'use client'

import { Banknote, Info, ShieldCheck } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { env } from '@/lib/env'

export function PayoutFeatureCard() {
  const isPayoutEnabled = Boolean(env.NEXT_PUBLIC_ENABLE_ADMIN_PAYOUT_UI)

  if (!isPayoutEnabled) {
    return (
      <Card className='border-dashed'>
        <CardHeader className='pb-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              <Banknote className='text-muted-foreground' />
              <CardTitle className='text-base font-semibold'>
                Manajemen Payout Petani (Modul Bersyarat)
              </CardTitle>
            </div>
            <Badge variant='outline'>Menunggu Integrasi Gateway</Badge>
          </div>
          <CardDescription>
            Sistem escrow PanganTani menahan dana hingga konfirmasi serah terima panen (PIN Pickup)
            selesai sebelum penyaluran ke rekening petani.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <Info />
            <AlertDescription className='text-meta'>
              Penyaluran otomatis melalui API Payout Bank / Iris Midtrans sedang dalam tahap
              integrasi uji sandbox. Saat ini pencairan dana petani diproses manual oleh tim
              keuangan dengan SLA 1×24 jam kerja setelah transaksi berstatus selesai.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className='min-w-0'>
      <CardHeader className='pb-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex items-center gap-2'>
            <Banknote className='text-primary' />
            <CardTitle className='text-base font-semibold'>Manajemen Payout Petani</CardTitle>
          </div>
          <Badge variant='default'>Aktif (Live Sandbox)</Badge>
        </div>
        <CardDescription>
          Monitoring saldo escrow dan batch eksekusi pencairan dana hasil panen
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
          <div className='flex flex-col gap-1 rounded-lg border border-border p-3'>
            <span className='text-meta text-muted-foreground'>Saldo Escrow Tertahan</span>
            <span className='font-mono text-base font-semibold text-foreground'>Rp 14.850.000</span>
            <span className='text-meta text-muted-foreground'>Menunggu penyelesaian pesanan</span>
          </div>
          <div className='flex flex-col gap-1 rounded-lg border border-border p-3'>
            <span className='text-meta text-muted-foreground'>Siap Dicairkan</span>
            <span className='font-mono text-base font-semibold text-foreground'>Rp 6.200.000</span>
            <span className='text-meta text-muted-foreground'>Pesanan terverifikasi tuntas</span>
          </div>
          <div className='flex flex-col gap-1 rounded-lg border border-border p-3'>
            <span className='text-meta text-muted-foreground'>Antrean Pencairan</span>
            <span className='font-mono text-base font-semibold text-foreground'>3 Pengajuan</span>
            <span className='text-meta text-muted-foreground'>SLA maks 1x24 jam</span>
          </div>
        </div>

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2 text-meta text-muted-foreground'>
            <ShieldCheck className='text-primary' />
            <span>Kepatuhan escrow bank terjamin dengan pencatatan audit log ganda</span>
          </div>
          <Button className='min-h-11 w-full sm:w-auto'>Proses Batch Payout</Button>
        </div>
      </CardContent>
    </Card>
  )
}
