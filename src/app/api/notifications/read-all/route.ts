import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { markAllNotificationsRead } from '@/lib/server/notifications/notifications.service'

export async function PATCH() {
  try {
    const session = await requireSession()
    const result = await markAllNotificationsRead(session.userId)
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
