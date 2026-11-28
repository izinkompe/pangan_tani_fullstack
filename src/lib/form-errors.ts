function readErrorMessage(error: unknown): string {
  if (typeof error === 'string') {
    return error
  }

  if (error !== null && typeof error === 'object' && 'message' in error) {
    if (typeof error.message === 'string') {
      return error.message
    }
    if (error.message !== undefined && error.message !== null) {
      return String(error.message)
    }
  }

  return ''
}

export function getFieldErrorMessages(errors: unknown[]): Array<{ message: string }> {
  const result: Array<{ message: string }> = []

  for (const error of errors) {
    const message = readErrorMessage(error)
    if (message !== '') {
      result.push({ message })
    }
  }

  return result
}
