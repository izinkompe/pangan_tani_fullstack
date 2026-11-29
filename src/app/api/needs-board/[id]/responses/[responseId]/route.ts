import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import {
  NeedResponseParamsSchema,
  SaveNeedResponseBodySchema,
} from '@/lib/server/needs-board/needs-board.dto'
import {
  deleteNeedResponse,
  updateNeedResponse,
} from '@/lib/server/needs-board/needs-board.service'

type RouteContext = { params: Promise<{ id: string; responseId: string }> }

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:needs:manage')
    const { id, responseId } = parseParams(NeedResponseParamsSchema, await context.params)
    const body = await parseBody(SaveNeedResponseBodySchema, request)
    return NextResponse.json(await updateNeedResponse(session, id, responseId, body))
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:needs:manage')
    const { id, responseId } = parseParams(NeedResponseParamsSchema, await context.params)
    return NextResponse.json(await deleteNeedResponse(session.userId, id, responseId))
  } catch (error) {
    return handleRouteError(error)
  }
}
