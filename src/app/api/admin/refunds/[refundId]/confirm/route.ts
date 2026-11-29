import { NextResponse } from 'next/server'
import {
  AdminRefundIdParamsSchema,
  ConfirmAdminRefundBodySchema,
} from '@/lib/server/admin/admin.dto'
import { confirmAdminRefund } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ refundId: string }> }

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('admin:refunds:manage')
    const { refundId } = parseParams(AdminRefundIdParamsSchema, await context.params)
    const body = await parseBody(ConfirmAdminRefundBodySchema, request)
    return NextResponse.json(await confirmAdminRefund(session.userId, refundId, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
