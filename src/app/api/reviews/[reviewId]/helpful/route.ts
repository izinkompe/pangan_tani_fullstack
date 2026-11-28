import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { ReviewIdParamSchema } from '@/lib/server/interactions/interactions.dto'
import { toggleReviewHelpful } from '@/lib/server/interactions/interactions.service'

type RouteContext = { params: Promise<{ reviewId: string }> }

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession()
    const { reviewId } = parseParams(ReviewIdParamSchema, await context.params)
    return NextResponse.json(await toggleReviewHelpful(session.userId, reviewId))
  } catch (error) {
    return handleRouteError(error)
  }
}
