import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import {
  ReplyFarmerReviewBodySchema,
  ReviewIdParamSchema,
} from '@/lib/server/interactions/interactions.dto'
import { replyToFarmerReview } from '@/lib/server/interactions/interactions.service'

type RouteContext = { params: Promise<{ reviewId: string }> }

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:store:manage')
    const { reviewId } = parseParams(ReviewIdParamSchema, await context.params)
    const body = await parseBody(ReplyFarmerReviewBodySchema, request)
    return NextResponse.json(await replyToFarmerReview(session.userId, reviewId, body.reply))
  } catch (error) {
    return handleRouteError(error)
  }
}
