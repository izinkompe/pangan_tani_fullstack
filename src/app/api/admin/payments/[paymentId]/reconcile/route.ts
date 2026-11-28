import { NextResponse } from 'next/server'
import { AdminPaymentIdParamsSchema } from '@/lib/server/admin/admin.dto'
import { reconcileAdminPayment } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ paymentId: string }> }

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('admin:payments:monitor')
    const { paymentId } = parseParams(AdminPaymentIdParamsSchema, await context.params)
    const result = await reconcileAdminPayment(session.userId, paymentId)
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
