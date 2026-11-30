import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { getUserFavorites } from '@/lib/server/interactions/interactions.service'

export async function GET() {
  try {
    const session = await requireRole(['buyer'])
    return NextResponse.json(await getUserFavorites(session.userId))
  } catch (error) {
    return handleRouteError(error)
  }
}
