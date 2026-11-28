import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { BookmarkListOfferParamsSchema } from '@/lib/server/interactions/interactions.dto'
import { toggleBookmarkListOffer } from '@/lib/server/interactions/interactions.service'

type RouteContext = {
  params: Promise<{ listId: string; offerId: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { listId, offerId } = parseParams(BookmarkListOfferParamsSchema, await context.params)
    return NextResponse.json(await toggleBookmarkListOffer(session.userId, listId, offerId))
  } catch (error) {
    return handleRouteError(error)
  }
}
