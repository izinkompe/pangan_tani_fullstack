const FORMULA_PREFIX_PATTERN = /^[\t\r=+\-@]/

export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value)
  const neutralized = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw
  const escaped = neutralized.replace(/"/g, '""')
  if (
    neutralized !== raw ||
    escaped.includes(',') ||
    escaped.includes('"') ||
    escaped.includes('\n') ||
    escaped.includes('\r')
  ) {
    return `"${escaped}"`
  }
  return escaped
}
