import { TrendingDown } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
    <Card size='sm' className='bg-muted/30'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-sm font-medium'>
          <TrendingDown className='icon-sm text-primary' aria-hidden='true' />
          <span>Simulasi Penurunan Harga Otomatis</span>
        </CardTitle>
      </CardHeader>
      <CardContent className='flex flex-col gap-1.5'>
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
      </CardContent>
    </Card>
  )
}
