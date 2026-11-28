import { getNeonAuth, isNeonAuthConfigured } from '@/lib/auth/auth'
import { NextResponse } from 'next/server'

type RouteContext = {
  params: Promise<{ path: string[] }>
}

function unconfiguredResponse() {
  return NextResponse.json(
    { message: 'Neon Auth belum dikonfigurasi pada environment ini', code: 'AUTH_UNCONFIGURED' },
    { status: 503 }
  )
}

export async function GET(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().GET(request, context)
}

export async function POST(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().POST(request, context)
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().PUT(request, context)
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().PATCH(request, context)
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().DELETE(request, context)
}
