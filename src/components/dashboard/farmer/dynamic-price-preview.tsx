import { TrendingDown } from 'lucide-react'

import { getDynamicPriceScheduleSteps } from '@/lib/data/offer-detail-helpers'
import type { DynamicPriceRule } from '@/types/api/offers'

interface DynamicPricePreviewProps {
  rule: DynamicPriceRule
  startsAt?: string
  orderDeadline?: string
}

export function DynamicPricePreview({ rule }: DynamicPricePreviewProps) {
  if (
    !Number.isFinite(rule.startPrice) ||
    !Number.isFinite(rule.minPrice) ||
    !Number.isFinite(rule.dropIntervalHours) ||
    !Number.isFinite(rule.dropAmount) ||
    rule.startPrice <= 0 ||
    rule.minPrice <= 0 ||
    rule.dropIntervalHours <= 0 ||
    rule.dropAmount <= 0 ||
    rule.minPrice > rule.startPrice
  ) {
    return null
  }

  const steps = getDynamicPriceScheduleSteps(rule.startPrice, rule)

  return (
    <div className='space-y-2 rounded-lg border bg-muted/30 p-3'>
      <div className='flex items-center gap-2 text-sm font-medium'>
        <TrendingDown className='size-4 text-primary' />
        <span>Simulasi Penurunan Harga Otomatis</span>
      </div>
      <div className='space-y-1.5'>
        {steps.map((step, index) => (
          <div
            key={`${step.stepNumber}-${step.hoursFromStart}`}
            className='flex items-center justify-between text-sm'
          >
            <span className='text-muted-foreground'>
              {index === 0 ? 'Harga awal' : `Setelah +${step.hoursFromStart} jam`}
            </span>
            <span className='font-medium text-foreground'>{step.priceFormatted}/kg</span>
          </div>
        ))}
      </div>
    </div>
  )
}
