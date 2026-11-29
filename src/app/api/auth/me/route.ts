import { desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import {
  farmerProfiles,
  farmerVerifications,
  userAddresses,
  userPreferences,
  userProfiles,
} from '@/lib/db/schema'
import { isAuthRelaxed } from '@/lib/auth/rbac'
import {
  applySessionRoleCookiesToResponse,
  clearSessionRoleCookiesOnResponse,
} from '@/lib/auth/session-cookies-server'
import { getServerSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'

export async function GET() {
  try {
    const session = await getServerSession()
    if (!session) {
      const response = NextResponse.json(null, { status: 200 })
      if (!isAuthRelaxed()) {
        clearSessionRoleCookiesOnResponse(response)
      }
      return response
    }

    const db = getDb()
    await db
      .insert(userProfiles)
      .values({
        userId: session.userId,
        role: 'buyer',
        name: session.name,
        email: session.email,
      })
      .onConflictDoNothing()

    await db.insert(userPreferences).values({ userId: session.userId }).onConflictDoNothing()

    const [profileRows, addressRows, prefRows, farmerProfileRows, farmerVerificationRows] =
      await Promise.all([
        db
          .select({
            id: userProfiles.userId,
            role: userProfiles.role,
            name: userProfiles.name,
            email: userProfiles.email,
            phone: userProfiles.phone,
            isPhoneVerified: userProfiles.phoneVerified,
            organization: userProfiles.organization,
            avatarUrl: userProfiles.avatarUrl,
            isVerifiedFarmer: userProfiles.isVerifiedFarmer,
            createdAt: userProfiles.createdAt,
            updatedAt: userProfiles.updatedAt,
          })
          .from(userProfiles)
          .where(eq(userProfiles.userId, session.userId))
          .limit(1),
        db
          .select({
            id: userAddresses.id,
            label: userAddresses.label,
            areaName: userAddresses.areaName,
            fullAddress: userAddresses.fullAddress,
            latitude: userAddresses.latitude,
            longitude: userAddresses.longitude,
            isDefault: userAddresses.isDefault,
            notes: userAddresses.notes,
          })
          .from(userAddresses)
          .where(eq(userAddresses.userId, session.userId)),
        db
          .select({
            notifyExpiringOffers: userPreferences.notifyExpiringOffers,
            notifyPriceDrops: userPreferences.notifyPriceDrops,
            notifyOrderUpdates: userPreferences.notifyOrderUpdates,
            notifyNeedsBoard: userPreferences.notifyNeedsBoard,
            preferredCategories: userPreferences.preferredCategories,
            maxRadiusKm: userPreferences.maxRadiusKm,
          })
          .from(userPreferences)
          .where(eq(userPreferences.userId, session.userId))
          .limit(1),
        db
          .select({ farmerId: farmerProfiles.farmerId })
          .from(farmerProfiles)
          .where(eq(farmerProfiles.farmerId, session.userId))
          .limit(1),
        db
          .select({ status: farmerVerifications.status })
          .from(farmerVerifications)
          .where(eq(farmerVerifications.farmerId, session.userId))
          .orderBy(desc(farmerVerifications.createdAt))
          .limit(1),
      ])

    const profile = profileRows[0]
    if (!profile) {
      return NextResponse.json(null, { status: 200 })
    }

    const onboardingCompleted = profile.role === 'farmer' ? Boolean(farmerProfileRows[0]) : true
    const verificationStatus =
      farmerVerificationRows[0]?.status ?? (profile.role === 'farmer' ? 'draft' : undefined)

    const response = NextResponse.json({
      ...profile,
      isEmailVerified: session.emailVerified,
      emailVerifiedAt: session.emailVerified ? profile.updatedAt.toISOString() : null,
      onboardingCompleted,
      verificationStatus,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
      addresses: addressRows.map((address) => ({
        ...address,
        notes: address.notes ?? undefined,
      })),
      preferences: prefRows[0] ?? null,
    })
    applySessionRoleCookiesToResponse(response, profile.role)
    return response
  } catch (error) {
    return handleRouteError(error)
  }
}
