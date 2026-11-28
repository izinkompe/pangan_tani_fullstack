import { format, isValid, parseISO } from 'date-fns'

export function parseCalendarDate(value: string): Date | undefined {
  const date = parseISO(value)

  return isValid(date) && formatCalendarDate(date) === value ? date : undefined
}

export function formatCalendarDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function getTodayStart(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}
