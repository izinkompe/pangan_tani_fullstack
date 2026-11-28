import 'server-only'
import { desc, eq } from 'drizzle-orm'

import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { auditLogs, farmerVerifications } from '@/lib/db/schema'
import { createSignedPrivateReadUrl } from '@/lib/server/storage/r2'
import {
  type FarmerVerificationDetail,
  maskIdCardNumber,
  type PatchFarmerVerificationBodyDTO,
} from './farmer-verification.dto'

async function safePrivateReadUrl(objectKey: string): Promise<string | null> {
  try {
    return await createSignedPrivateReadUrl(objectKey, 120)
  } catch {
    return null
  }
}

function assertOwnedObjectKey(
  key: string | undefined,
  prefix: string,
  userId: string,
  label: string
): void {
  if (!key) return
  if (!key.startsWith(`${prefix}/${userId}/`)) {
    throw new ApiError(
      400,
      `Kunci berkas ${label} tidak valid untuk akun ini`,
      'INVALID_OBJECT_KEY'
    )
  }
}

export async function getFarmerVerificationDetail(
  farmerId: string
): Promise<FarmerVerificationDetail> {
  const db = getDb()
  const [row] = await db
    .select()
    .from(farmerVerifications)
    .where(eq(farmerVerifications.farmerId, farmerId))
    .orderBy(desc(farmerVerifications.createdAt))
    .limit(1)

  if (!row) {
    throw new ApiError(404, 'Data verifikasi petani belum ditemukan', 'NOT_FOUND')
  }

  const [identityReadUrl, farmReadUrl] = await Promise.all([
    safePrivateReadUrl(row.identityObjectKey),
    safePrivateReadUrl(row.farmObjectKey),
  ])

  return {
    id: row.id,
    farmerId: row.farmerId,
    status: row.status,
    maskedIdCardNumber: maskIdCardNumber(row.idCardNumber),
    identityObjectKey: row.identityObjectKey,
    farmObjectKey: row.farmObjectKey,
    identityReadUrl,
    farmReadUrl,
    reviewNotes: row.reviewNotes ?? undefined,
    identityReviewNote: row.identityReviewNote ?? undefined,
    farmReviewNote: row.farmReviewNote ?? undefined,
    profileReviewNote: row.profileReviewNote ?? undefined,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function reviseFarmerVerification(
  farmerId: string,
  body: PatchFarmerVerificationBodyDTO
): Promise<FarmerVerificationDetail> {
  assertOwnedObjectKey(body.identityObjectKey, 'farmer_identity', farmerId, 'KTP')
  assertOwnedObjectKey(body.farmObjectKey, 'farmer_farm_doc', farmerId, 'kebun')

  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(farmerVerifications)
      .where(eq(farmerVerifications.farmerId, farmerId))
      .orderBy(desc(farmerVerifications.createdAt))
      .for('update')
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Data verifikasi petani belum ditemukan', 'NOT_FOUND')
    }

    if (existing.status === 'approved') {
      throw new ApiError(
        409,
        'Verifikasi akun sudah disetujui dan tidak dapat direvisi',
        'ALREADY_APPROVED'
      )
    }

    const nextStatus = existing.status === 'pending' ? 'pending' : 'under_review'

    await tx
      .update(farmerVerifications)
      .set({
        idCardNumber: body.idCardNumber ?? existing.idCardNumber,
        identityObjectKey: body.identityObjectKey ?? existing.identityObjectKey,
        farmObjectKey: body.farmObjectKey ?? existing.farmObjectKey,
        identityReviewNote:
          body.identityObjectKey || body.idCardNumber ? null : existing.identityReviewNote,
        farmReviewNote: body.farmObjectKey ? null : existing.farmReviewNote,
        status: nextStatus,
        updatedAt: now,
      })
      .where(eq(farmerVerifications.id, existing.id))

    await tx.insert(auditLogs).values({
      actorId: farmerId,
      action: 'farmer.verification.revised',
      targetType: 'farmer_verification',
      targetId: existing.id,
      beforeState: {
        status: existing.status,
        identityObjectKey: existing.identityObjectKey,
        farmObjectKey: existing.farmObjectKey,
      },
      afterState: {
        status: nextStatus,
        identityObjectKey: body.identityObjectKey ?? existing.identityObjectKey,
        farmObjectKey: body.farmObjectKey ?? existing.farmObjectKey,
      },
    })
  })

  return getFarmerVerificationDetail(farmerId)
}
