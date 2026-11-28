'use client'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { BuyerCategorySlug } from '@/lib/data/categories'
import type { CatalogFilterState } from '@/lib/data/catalog-params'
import { FilterSheetBody } from './catalog-filter-body'

interface CatalogFilterSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: CatalogFilterState
  fixedCategory?: BuyerCategorySlug
  onApply: (nextState: CatalogFilterState) => void
}

export function CatalogFilterSheet({
  open,
  onOpenChange,
  state,
  fixedCategory,
  onApply,
}: CatalogFilterSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='left'
        className='flex h-dvh w-full! max-w-full! flex-col gap-0 p-0 sm:max-w-md!'
      >
        <SheetHeader className='border-b border-border px-5 py-4 pr-12'>
          <SheetTitle>Semua filter</SheetTitle>
          <SheetDescription>
            Saring panen menurut kondisi, harga per kilogram, stok, dan jadwal ambil.
          </SheetDescription>
        </SheetHeader>

        {open && (
          <FilterSheetBody
            key='open'
            initialState={state}
            fixedCategory={fixedCategory}
            onApply={onApply}
            onClose={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
