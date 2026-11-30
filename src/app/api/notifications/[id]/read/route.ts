import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { NotificationIdParamsSchema } from '@/lib/server/notifications/notifications.dto'
import { markNotificationRead } from '@/lib/server/notifications/notifications.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession()
    const { id } = parseParams(NotificationIdParamsSchema, await context.params)
    const updated = await markNotificationRead(session.userId, id)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
