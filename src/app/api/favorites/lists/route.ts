import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'
import { CreateBookmarkListBodySchema } from '@/lib/server/interactions/interactions.dto'
import {
  createUserBookmarkList,
  listUserBookmarkLists,
} from '@/lib/server/interactions/interactions.service'

export async function GET() {
  try {
    const session = await requireRole(['buyer'])
    return NextResponse.json(await listUserBookmarkLists(session.userId))
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(['buyer'])
    const body = await parseBody(CreateBookmarkListBodySchema, request)
    return NextResponse.json(await createUserBookmarkList(session.userId, body.name), {
      status: 201,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
