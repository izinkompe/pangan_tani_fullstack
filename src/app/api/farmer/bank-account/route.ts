import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { UpdateFarmerBankAccountBodySchema } from '@/lib/server/farmers/farmers.dto'
import { getFarmerBankAccount, updateFarmerBankAccount } from '@/lib/server/farmers/farmers.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'

export async function GET() {
  try {
    const session = await requirePermission('farmer:store:manage')
    const account = await getFarmerBankAccount(session.userId)
    return NextResponse.json(account)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requirePermission('farmer:store:manage')
    if (!session.emailVerified) {
      throw new ApiError(
        403,
        'Verifikasi email akun terlebih dahulu sebelum mengubah rekening penerimaan dana.',
        'EMAIL_NOT_VERIFIED'
      )
    }
    const body = await parseBody(UpdateFarmerBankAccountBodySchema, request)
    const updated = await updateFarmerBankAccount(session.userId, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
