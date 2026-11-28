import { formatWeightKg } from '@/lib/format'
import { cn } from '@/lib/utils'

interface StockBreakdownProps {
  availableStockKg: number
  reservedStockKg: number
  soldStockKg: number
  unfitStockKg?: number
  variant?: 'compact' | 'detailed'
  className?: string
}

export function StockBreakdown({
  availableStockKg,
  reservedStockKg,
  soldStockKg,
  unfitStockKg = 0,
  variant = 'compact',
  className,
}: StockBreakdownProps) {
  if (variant === 'detailed') {
    return (
      <div className={cn('grid grid-cols-2 gap-2 sm:grid-cols-4', className)}>
        <div className='rounded-lg border bg-card p-2.5'>
          <p className='text-meta text-muted-foreground'>Tersedia</p>
          <p className='text-sm font-semibold text-foreground'>
            {formatWeightKg(availableStockKg)}
          </p>
        </div>
        <div className='rounded-lg border bg-card p-2.5'>
          <p className='text-meta text-muted-foreground'>Dipesan</p>
          <p className='text-sm font-semibold text-amber-700 dark:text-amber-400'>
            {formatWeightKg(reservedStockKg)}
          </p>
        </div>
        <div className='rounded-lg border bg-card p-2.5'>
          <p className='text-meta text-muted-foreground'>Terjual</p>
          <p className='text-sm font-semibold text-primary'>{formatWeightKg(soldStockKg)}</p>
        </div>
        <div className='rounded-lg border bg-card p-2.5'>
          <p className='text-meta text-muted-foreground'>Tidak Layak</p>
          <p className='text-sm font-semibold text-destructive'>{formatWeightKg(unfitStockKg)}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-sm', className)}>
      <span className='font-semibold text-foreground'>
        Tersedia: {formatWeightKg(availableStockKg)}
      </span>
      <span className='text-muted-foreground'>Dipesan: {formatWeightKg(reservedStockKg)}</span>
      <span className='text-muted-foreground'>Terjual: {formatWeightKg(soldStockKg)}</span>
      {unfitStockKg > 0 && (
        <span className='text-destructive'>Tidak Layak: {formatWeightKg(unfitStockKg)}</span>
      )}
    </div>
  )
}
