import { and, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getDb } from '@/lib/db'
import {
  farmerBankAccounts,
  farmerFarms,
  farmerProfiles,
  farmerStores,
  farmerVerifications,
  userProfiles,
} from '@/lib/db/schema'
import { requireSession } from '@/lib/server/http/auth-guard'
import { ApiError } from '@/lib/api/errors'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { enforceRateLimit } from '@/lib/server/http/rate-limit'
import { parseBody } from '@/lib/server/http/validate'

const FarmerTypeInputSchema = z
  .enum(['individual', 'poktan', 'farmer_group', 'cooperative', 'agribusiness'])
  .transform((value) => (value === 'poktan' ? 'farmer_group' : value))

const RegisterFarmerBodySchema = z.object({
  farmerType: FarmerTypeInputSchema,
  farmName: z.string().trim().min(2).max(120),
  commodities: z.array(z.string().trim().min(1)).min(1),
  phone: z.string().trim().min(9).max(20),
  areaName: z.string().trim().min(2).max(120),
  fullAddress: z.string().trim().min(5).max(300),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  pickupNotes: z.string().trim().max(500).optional(),
  bankName: z.string().trim().min(2).max(60),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{8,20}$/),
  accountHolderName: z.string().trim().min(3).max(120),
  idCardNumber: z
    .string()
    .trim()
    .regex(/^\d{16}$/),
  identityObjectKey: z.string().trim().min(1),
  farmObjectKey: z.string().trim().min(1),
})

export async function POST(request: Request) {
  try {
    const session = await requireSession()
    if (session.role === 'admin') {
      throw new ApiError(
        403,
        'Akun administrator tidak dapat didaftarkan sebagai petani',
        'FORBIDDEN'
      )
    }
    await enforceRateLimit({
      namespace: 'register-farmer',
      identifier: session.userId,
      limit: 5,
      windowSeconds: 300,
    })

    const body = await parseBody(RegisterFarmerBodySchema, request)
    const db = getDb()

    const result = await db.transaction(async (tx) => {
      const [savedProfile] = await tx
        .insert(userProfiles)
        .values({
          userId: session.userId,
          role: 'farmer',
          name: session.name,
          email: session.email,
          phone: body.phone,
          organization: body.farmName,
          isVerifiedFarmer: false,
        })
        .onConflictDoUpdate({
          target: userProfiles.userId,
          set: {
            role: 'farmer',
            phone: body.phone,
            organization: body.farmName,
            isVerifiedFarmer: false,
            updatedAt: new Date(),
          },
        })
        .returning({
          userId: userProfiles.userId,
          role: userProfiles.role,
          name: userProfiles.name,
          email: userProfiles.email,
          phone: userProfiles.phone,
          phoneVerified: userProfiles.phoneVerified,
          organization: userProfiles.organization,
          avatarUrl: userProfiles.avatarUrl,
          isVerifiedFarmer: userProfiles.isVerifiedFarmer,
          createdAt: userProfiles.createdAt,
          updatedAt: userProfiles.updatedAt,
        })

      await tx
        .insert(farmerProfiles)
        .values({
          farmerId: session.userId,
          farmerType: body.farmerType,
          farmName: body.farmName,
          commodities: body.commodities,
          pickupNotes: body.pickupNotes,
        })
        .onConflictDoNothing()

      await tx
        .insert(farmerStores)
        .values({
          farmerId: session.userId,
          storeName: body.farmName,
          areaName: body.areaName,
          pickupInstructions: body.pickupNotes,
          isOpen: true,
        })
        .onConflictDoNothing()

      await tx
        .insert(farmerBankAccounts)
        .values({
          farmerId: session.userId,
          bankName: body.bankName,
          accountNumber: body.accountNumber,
          accountHolderName: body.accountHolderName,
          isVerified: false,
        })
        .onConflictDoNothing()

      const [existingPrimaryFarm] = await tx
        .select({ id: farmerFarms.id })
        .from(farmerFarms)
        .where(and(eq(farmerFarms.farmerId, session.userId), eq(farmerFarms.isPrimary, true)))
        .limit(1)

      if (existingPrimaryFarm) {
        await tx
          .update(farmerFarms)
          .set({
            name: body.farmName,
            areaName: body.areaName,
            fullAddress: body.fullAddress,
            latitude: body.latitude,
            longitude: body.longitude,
            commodities: body.commodities,
            pickupNotes: body.pickupNotes,
            updatedAt: new Date(),
          })
          .where(eq(farmerFarms.id, existingPrimaryFarm.id))
      } else {
        await tx.insert(farmerFarms).values({
          farmerId: session.userId,
          name: body.farmName,
          areaName: body.areaName,
          fullAddress: body.fullAddress,
          latitude: body.latitude,
          longitude: body.longitude,
          commodities: body.commodities,
          pickupNotes: body.pickupNotes,
          isPrimary: true,
        })
      }

      const [existingVerification] = await tx
        .select({ id: farmerVerifications.id, status: farmerVerifications.status })
        .from(farmerVerifications)
        .where(eq(farmerVerifications.farmerId, session.userId))
        .orderBy(desc(farmerVerifications.createdAt))
        .limit(1)

      if (existingVerification) {
        if (existingVerification.status !== 'approved') {
          await tx
            .update(farmerVerifications)
            .set({
              idCardNumber: body.idCardNumber,
              identityObjectKey: body.identityObjectKey,
              farmObjectKey: body.farmObjectKey,
              status: 'pending',
              updatedAt: new Date(),
            })
            .where(eq(farmerVerifications.id, existingVerification.id))
        }
      } else {
        await tx.insert(farmerVerifications).values({
          farmerId: session.userId,
          idCardNumber: body.idCardNumber,
          identityObjectKey: body.identityObjectKey,
          farmObjectKey: body.farmObjectKey,
          status: 'pending',
        })
      }

      const nowIso = new Date().toISOString()

      return {
        id: savedProfile?.userId ?? session.userId,
        role: 'farmer' as const,
        name: savedProfile?.name ?? session.name,
        email: savedProfile?.email ?? session.email,
        phone: savedProfile?.phone ?? body.phone,
        isPhoneVerified: savedProfile?.phoneVerified ?? false,
        organization: savedProfile?.organization ?? body.farmName,
        avatarUrl: savedProfile?.avatarUrl ?? undefined,
        isVerifiedFarmer: savedProfile?.isVerifiedFarmer ?? false,
        createdAt: savedProfile ? savedProfile.createdAt.toISOString() : nowIso,
        updatedAt: savedProfile ? savedProfile.updatedAt.toISOString() : nowIso,
      }
    })

    return NextResponse.json({ user: result }, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
