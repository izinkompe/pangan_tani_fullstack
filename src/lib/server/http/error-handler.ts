import { NextResponse } from 'next/server'
import { z } from 'zod'
import { ApiError } from '@/lib/api/errors'
import { logger } from '@/lib/logger'

interface PostgresErrorLike {
  code?: string
  constraint?: string
}

function getPostgresErrorCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null
  const direct = (error as PostgresErrorLike).code
  if (typeof direct === 'string') return direct
  const cause = (error as { cause?: PostgresErrorLike }).cause
  if (cause && typeof cause.code === 'string') return cause.code
  return null
}

function mapPostgresError(
  code: string
): { status: number; message: string; errorCode: string } | null {
  if (code === '23505') {
    return { status: 409, message: 'Data sudah terdaftar atau duplikat', errorCode: 'CONFLICT' }
  }
  if (code === '23503') {
    return {
      status: 400,
      message: 'Referensi data tidak ditemukan',
      errorCode: 'INVALID_REFERENCE',
    }
  }
  if (code === '23514') {
    return {
      status: 400,
      message: 'Nilai melanggar batasan integritas data',
      errorCode: 'CONSTRAINT_VIOLATION',
    }
  }
  if (code === '40001') {
    return {
      status: 409,
      message: 'Konflik transaksi paralel, silakan coba lagi',
      errorCode: 'TRANSACTION_CONFLICT',
    }
  }
  return null
}

export function handleRouteError(error: unknown, requestId?: string): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { message: error.message, code: error.code, details: error.details },
      { status: error.status }
    )
  }

  if (error instanceof z.ZodError) {
    return NextResponse.json(
      {
        message: 'Data permintaan tidak valid',
        code: 'VALIDATION_ERROR',
        details: z.flattenError(error),
      },
      { status: 400 }
    )
  }

  const pgCode = getPostgresErrorCode(error)
  if (pgCode) {
    const mapped = mapPostgresError(pgCode)
    if (mapped) {
      return NextResponse.json(
        { message: mapped.message, code: mapped.errorCode },
        { status: mapped.status }
      )
    }
  }

  logger.error(
    { requestId, err: error instanceof Error ? error.message : 'unknown_error' },
    'Unhandled API route error'
  )

  return NextResponse.json(
    { message: 'Terjadi kesalahan pada server', code: 'INTERNAL_SERVER_ERROR' },
    { status: 500 }
  )
}
