import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { getCachedPublicFarmerStore } from '@/lib/server/farmers/farmers.cached'
import { FarmerIdParamsSchema } from '@/lib/server/farmers/farmers.dto'
import { isUserFollowingFarmer } from '@/lib/server/farmers/farmers.repository'
import { getServerSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'

type RouteContext = {
  params: Promise<{ farmerId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { farmerId } = parseParams(FarmerIdParamsSchema, await context.params)
    const [store, session] = await Promise.all([
      getCachedPublicFarmerStore(farmerId),
      getServerSession(),
    ])
    if (!store) {
      throw new ApiError(404, 'Toko petani tidak ditemukan', 'NOT_FOUND')
    }
    if (session) {
      const isFollowing = await isUserFollowingFarmer(session.userId, farmerId)
      return NextResponse.json({ ...store, isFollowing })
    }
    return NextResponse.json(store)
  } catch (error) {
    return handleRouteError(error)
  }
}
