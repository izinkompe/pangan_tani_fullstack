import { NextResponse } from 'next/server'
import {
  AdminOfferIdParamsSchema,
  ModerateAdminOfferBodySchema,
} from '@/lib/server/admin/admin.dto'
import { moderateAdminOffer } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ offerId: string }> }

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('admin:offers:moderate')
    const { offerId } = parseParams(AdminOfferIdParamsSchema, await context.params)
    const body = await parseBody(ModerateAdminOfferBodySchema, request)
    return NextResponse.json(await moderateAdminOffer(session.userId, offerId, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
