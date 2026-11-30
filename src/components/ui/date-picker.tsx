'use client'

import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { format, type Locale } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react'
import { dateMatchModifiers, type DayPickerProps } from 'react-day-picker'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatCalendarDate, parseCalendarDate } from '@/lib/date'

export interface DatePickerProps extends Pick<
  ComponentProps<'button'>,
  'id' | 'ref' | 'aria-invalid' | 'aria-describedby'
> {
  onBlur?: () => void
  triggerDisabled?: boolean
  value?: Date
  onValueChange?: (date: Date | undefined) => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  placeholder?: string
  displayValue?: string
  ariaLabel?: string
  disabled?: DayPickerProps['disabled']
  defaultMonth?: Date
  locale?: Locale
  align?: 'start' | 'center' | 'end'
  leadingIcon?: ReactNode
  showChevron?: boolean
  showTodayAction?: boolean
  todayLabel?: string
  onToday?: () => void
  showClearAction?: boolean
  clearLabel?: string
  onClear?: () => void
  triggerClassName?: string
  contentClassName?: string
}

export function DatePicker({
  id,
  ref,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  onBlur,
  triggerDisabled,
  value,
  onValueChange,
  open: controlledOpen,
  onOpenChange,
  placeholder = 'Pilih tanggal',
  displayValue,
  ariaLabel,
  disabled,
  defaultMonth,
  locale = idLocale,
  align = 'start',
  leadingIcon,
  showChevron = true,
  showTodayAction = false,
  todayLabel = 'Hari ini',
  onToday,
  showClearAction = false,
  clearLabel = 'Hapus',
  onClear,
  triggerClassName,
  contentClassName,
}: DatePickerProps) {
  const valueId = useId()
  const [today, setToday] = useState<Date | undefined>(undefined)
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && showTodayAction) {
      setToday(new Date())
    }
    if (!isControlled) {
      setUncontrolledOpen(nextOpen)
    }
    onOpenChange?.(nextOpen)
    if (!nextOpen) onBlur?.()
  }

  const labelText = displayValue ?? (value ? format(value, 'd MMM yyyy', { locale }) : placeholder)
  const describedBy = [value && (id || ariaLabel) ? valueId : undefined, ariaDescribedBy]
    .filter(Boolean)
    .join(' ')
  const todayDisabled = disabled && today ? dateMatchModifiers(today, disabled) : false
  const hasFooter = showTodayAction || showClearAction

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            ref={ref}
            disabled={triggerDisabled}
            aria-invalid={ariaInvalid}
            aria-describedby={describedBy || undefined}
            onBlur={() => {
              if (!open) onBlur?.()
            }}
            type='button'
            variant='outline'
            aria-label={ariaLabel}
            className={cn(
              'w-full min-w-0 justify-between gap-2 font-normal',
              !value && !displayValue && 'text-muted-foreground',
              triggerClassName
            )}
          />
        }
      >
        <span className='flex min-w-0 items-center gap-2'>
          {leadingIcon ?? <CalendarIcon data-icon='inline-start' aria-hidden='true' />}
          <span id={valueId} className='truncate tabular-nums'>
            {labelText}
          </span>
        </span>
        {showChevron && <ChevronDown data-icon='inline-end' aria-hidden='true' />}
      </PopoverTrigger>
      <PopoverContent
        align={align}
        aria-label='Kalender'
        initialFocus={false}
        className={cn(
          'w-auto max-w-[calc(100vw-2rem)] min-w-72 gap-0 p-0 sm:min-w-80',
          contentClassName
        )}
      >
        <Calendar
          mode='single'
          autoFocus
          selected={value}
          onSelect={(date) => {
            onValueChange?.(date)
            handleOpenChange(false)
          }}
          defaultMonth={defaultMonth ?? value}
          disabled={disabled}
          locale={locale}
          className='w-full [--cell-size:min(2.5rem,calc((100vw-3.5rem)/7))] pointer-coarse:[--cell-size:min(2.75rem,calc((100vw-3.5rem)/7))]'
          classNames={{ root: 'w-full' }}
        />
        {hasFooter && (
          <div className='flex items-center justify-between gap-2 px-2.5 pt-1 pb-2.5'>
            {showTodayAction ? (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                disabled={todayDisabled}
                onClick={() => {
                  if (onToday) {
                    onToday()
                  } else {
                    onValueChange?.(today ?? new Date())
                  }
                  handleOpenChange(false)
                }}
              >
                {todayLabel}
              </Button>
            ) : (
              <span />
            )}
            {showClearAction && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                disabled={!value}
                onClick={() => {
                  if (onClear) {
                    onClear()
                  } else {
                    onValueChange?.(undefined)
                  }
                  handleOpenChange(false)
                }}
              >
                {clearLabel}
              </Button>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

interface DatePickerFieldProps extends Omit<
  DatePickerProps,
  'value' | 'onValueChange' | 'disabled' | 'triggerDisabled' | 'onToday' | 'onClear'
> {
  name?: string
  value: string
  onValueChange: (value: string) => void
  min?: string
  max?: string
  disabled?: boolean
}

export function DatePickerField({
  name,
  value,
  onValueChange,
  min,
  max,
  disabled,
  showClearAction = true,
  ...props
}: DatePickerFieldProps) {
  const minDate = min ? parseCalendarDate(min) : undefined
  const maxDate = max ? parseCalendarDate(max) : undefined
  const selectedDate = parseCalendarDate(value)

  return (
    <>
      {name && <input type='hidden' name={name} value={value} disabled={disabled} />}
      <DatePicker
        {...props}
        value={selectedDate}
        defaultMonth={props.defaultMonth ?? selectedDate ?? minDate}
        onValueChange={(date) => onValueChange(date ? formatCalendarDate(date) : '')}
        disabled={[
          ...(minDate ? [{ before: minDate }] : []),
          ...(maxDate ? [{ after: maxDate }] : []),
        ]}
        triggerDisabled={disabled}
        showClearAction={showClearAction}
      />
    </>
  )
}
