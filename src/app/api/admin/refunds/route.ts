import { NextResponse } from 'next/server'
import { CreateAdminRefundBodySchema } from '@/lib/server/admin/admin.dto'
import { createAdminRefund, listAdminRefunds } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'

export async function GET() {
  try {
    await requirePermission('admin:refunds:manage')
    return NextResponse.json(await listAdminRefunds())
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requirePermission('admin:refunds:manage')
    const body = await parseBody(CreateAdminRefundBodySchema, request)
    return NextResponse.json(await createAdminRefund(session.userId, body), { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
