import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'
import { CreateNeedBodySchema } from '@/lib/server/needs-board/needs-board.dto'
import { createNeedRequest, listNeedRequests } from '@/lib/server/needs-board/needs-board.service'

export async function GET() {
  try {
    return NextResponse.json(await listNeedRequests())
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(['buyer'])
    const body = await parseBody(CreateNeedBodySchema, request)
    return NextResponse.json(await createNeedRequest(session.userId, body), { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
