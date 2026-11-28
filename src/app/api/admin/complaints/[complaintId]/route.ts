import { NextResponse } from 'next/server'
import {
  AdminComplaintIdParamsSchema,
  UpdateAdminComplaintBodySchema,
} from '@/lib/server/admin/admin.dto'
import { getAdminComplaintDetail, updateAdminComplaint } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ complaintId: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    await requirePermission('admin:complaints:resolve')
    const { complaintId } = parseParams(AdminComplaintIdParamsSchema, await context.params)
    return NextResponse.json(await getAdminComplaintDetail(complaintId))
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('admin:complaints:resolve')
    const { complaintId } = parseParams(AdminComplaintIdParamsSchema, await context.params)
    const body = await parseBody(UpdateAdminComplaintBodySchema, request)
    return NextResponse.json(await updateAdminComplaint(session.userId, complaintId, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
