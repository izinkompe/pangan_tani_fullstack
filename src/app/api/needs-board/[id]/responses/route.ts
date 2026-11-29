import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import {
  NeedIdParamsSchema,
  SaveNeedResponseBodySchema,
} from '@/lib/server/needs-board/needs-board.dto'
import { createNeedResponse } from '@/lib/server/needs-board/needs-board.service'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:needs:manage')
    const { id } = parseParams(NeedIdParamsSchema, await context.params)
    const body = await parseBody(SaveNeedResponseBodySchema, request)
    return NextResponse.json(await createNeedResponse(session, id, body), { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
