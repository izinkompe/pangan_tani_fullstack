import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { AdminPaymentIdParamsSchema } from '@/lib/server/admin/admin.dto'
import { getAdminPaymentDetail } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ paymentId: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    await requirePermission('admin:payments:monitor')
    const { paymentId } = parseParams(AdminPaymentIdParamsSchema, await context.params)
    const detail = await getAdminPaymentDetail(paymentId)
    if (!detail) {
      throw new ApiError(404, 'Pembayaran tidak ditemukan', 'NOT_FOUND')
    }
    return NextResponse.json(detail)
  } catch (error) {
    return handleRouteError(error)
  }
}
