import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { BookmarkListIdParamsSchema } from '@/lib/server/interactions/interactions.dto'
import { deleteUserBookmarkList } from '@/lib/server/interactions/interactions.service'

type RouteContext = { params: Promise<{ listId: string }> }

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { listId } = parseParams(BookmarkListIdParamsSchema, await context.params)
    return NextResponse.json(await deleteUserBookmarkList(session.userId, listId))
  } catch (error) {
    return handleRouteError(error)
  }
}
