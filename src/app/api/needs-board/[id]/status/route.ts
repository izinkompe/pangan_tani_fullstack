import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import {
  NeedIdParamsSchema,
  UpdateNeedStatusBodySchema,
} from '@/lib/server/needs-board/needs-board.dto'
import { updateNeedStatus } from '@/lib/server/needs-board/needs-board.service'

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { id } = parseParams(NeedIdParamsSchema, await context.params)
    const body = await parseBody(UpdateNeedStatusBodySchema, request)
    return NextResponse.json(await updateNeedStatus(session.userId, id, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
