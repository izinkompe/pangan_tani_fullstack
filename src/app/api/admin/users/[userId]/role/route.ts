import { NextResponse, type NextRequest } from 'next/server'
import {
  AdminUserIdParamsSchema,
  UpdateAdminUserRoleBodySchema,
} from '@/lib/server/admin/admin.dto'
import { updateAdminUserRole } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const actor = await requirePermission('admin:users:manage')
    const { userId } = parseParams(AdminUserIdParamsSchema, await context.params)
    const body = await parseBody(UpdateAdminUserRoleBodySchema, request)

    const updated = await updateAdminUserRole({
      actorId: actor.userId,
      targetUserId: userId,
      newRole: body.role,
      reason: body.reason,
    })

    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
