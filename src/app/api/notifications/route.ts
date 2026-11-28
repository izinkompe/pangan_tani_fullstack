import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'
import { NotificationListQuerySchema } from '@/lib/server/notifications/notifications.dto'
import { listNotificationsPage } from '@/lib/server/notifications/notifications.service'

export async function GET(request: Request) {
  try {
    const session = await requireSession()
    const query = parseQuery(NotificationListQuerySchema, request.url)
    const page = await listNotificationsPage(session.userId, query)
    return NextResponse.json(page)
  } catch (error) {
    return handleRouteError(error)
  }
}
