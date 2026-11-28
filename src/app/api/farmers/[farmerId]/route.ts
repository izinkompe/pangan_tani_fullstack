import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { getCachedPublicFarmerStore } from '@/lib/server/farmers/farmers.cached'
import { FarmerIdParamsSchema } from '@/lib/server/farmers/farmers.dto'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'

type RouteContext = {
  params: Promise<{ farmerId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { farmerId } = parseParams(FarmerIdParamsSchema, await context.params)
    const store = await getCachedPublicFarmerStore(farmerId)
    if (!store) {
      throw new ApiError(404, 'Toko petani tidak ditemukan', 'NOT_FOUND')
    }
    return NextResponse.json(store)
  } catch (error) {
    return handleRouteError(error)
  }
}
