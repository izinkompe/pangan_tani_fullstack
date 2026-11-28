import 'server-only'
import { desc, eq } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  auditLogs,
  farmerBankAccounts,
  farmerProfiles,
  farmerStores,
  farmerVerifications,
  userProfiles,
} from '@/lib/db/schema'
import { buildKvKey, deleteKvKey } from '@/lib/server/cache/kv-cache'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import { createSignedPrivateReadUrl, isR2Configured } from '@/lib/server/storage/r2'
import type {
  AdminFarmerDocuments,
  AdminFarmerItem,
  FarmerVerificationStatus,
} from '@/types/api/admin'
import type { VerifyAdminFarmerBodyDTO } from './admin.dto'

function maskTrailingDigits(
  value: string | null | undefined,
  visibleCount = 4
): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if (trimmed.length <= visibleCount) return trimmed
  return `•••• ${trimmed.slice(-visibleCount)}`
}

function normalizeFarmerType(
  value: 'individual' | 'farmer_group' | 'cooperative' | 'agribusiness' | null | undefined
): AdminFarmerItem['farmerType'] {
  if (!value) return undefined
  if (value === 'farmer_group') return 'poktan'
  if (value === 'agribusiness') return 'cooperative'
  return value
}

function normalizeCommodities(value: unknown): AdminFarmerItem['primaryCommodities'] {
  if (!Array.isArray(value)) return undefined
  const allowed = new Set(['sayuran', 'buah', 'padi-biji', 'rempah-umbi', 'lainnya'])
  const filtered = value.filter(
    (item): item is string => typeof item === 'string' && allowed.has(item)
  )
  return filtered.length > 0 ? (filtered as AdminFarmerItem['primaryCommodities']) : undefined
}

async function fetchFarmerItemById(farmerId: string): Promise<AdminFarmerItem | null> {
  const db = getDb()
  const rows = await db
    .select({
      id: userProfiles.userId,
      name: userProfiles.name,
      email: userProfiles.email,
      phone: userProfiles.phone,
      organization: userProfiles.organization,
      isVerifiedFarmer: userProfiles.isVerifiedFarmer,
      createdAt: userProfiles.createdAt,
      farmerType: farmerProfiles.farmerType,
      commodities: farmerProfiles.commodities,
      areaName: farmerStores.areaName,
      bankName: farmerBankAccounts.bankName,
      accountNumber: farmerBankAccounts.accountNumber,
      accountHolderName: farmerBankAccounts.accountHolderName,
      verificationId: farmerVerifications.id,
      verificationStatus: farmerVerifications.status,
      reviewNotes: farmerVerifications.reviewNotes,
      identityReviewNote: farmerVerifications.identityReviewNote,
      farmReviewNote: farmerVerifications.farmReviewNote,
      profileReviewNote: farmerVerifications.profileReviewNote,
      reviewedAt: farmerVerifications.reviewedAt,
    })
    .from(userProfiles)
    .leftJoin(farmerProfiles, eq(userProfiles.userId, farmerProfiles.farmerId))
    .leftJoin(farmerStores, eq(userProfiles.userId, farmerStores.farmerId))
    .leftJoin(farmerBankAccounts, eq(userProfiles.userId, farmerBankAccounts.farmerId))
    .leftJoin(farmerVerifications, eq(userProfiles.userId, farmerVerifications.farmerId))
    .where(eq(userProfiles.userId, farmerId))
    .limit(1)

  const row = rows[0]
  if (!row) return null

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? '-',
    organization: row.organization ?? undefined,
    farmerType: normalizeFarmerType(row.farmerType),
    primaryCommodities: normalizeCommodities(row.commodities),
    isVerifiedFarmer: row.isVerifiedFarmer,
    onboardingCompleted: Boolean(row.verificationId),
    verificationStatus: row.verificationStatus ?? (row.isVerifiedFarmer ? 'approved' : 'pending'),
    reviewNotes: row.reviewNotes ?? null,
    identityReviewNote: row.identityReviewNote ?? null,
    farmReviewNote: row.farmReviewNote ?? null,
    profileReviewNote: row.profileReviewNote ?? null,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    bankName: row.bankName ?? undefined,
    maskedAccountNumber: maskTrailingDigits(row.accountNumber),
    accountHolderName: row.accountHolderName ?? undefined,
    areaName: row.areaName ?? undefined,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function listAdminFarmers(): Promise<AdminFarmerItem[]> {
  const db = getDb()
  const rows = await db
    .select({
      id: userProfiles.userId,
      name: userProfiles.name,
      email: userProfiles.email,
      phone: userProfiles.phone,
      organization: userProfiles.organization,
      isVerifiedFarmer: userProfiles.isVerifiedFarmer,
      createdAt: userProfiles.createdAt,
      farmerType: farmerProfiles.farmerType,
      commodities: farmerProfiles.commodities,
      areaName: farmerStores.areaName,
      bankName: farmerBankAccounts.bankName,
      accountNumber: farmerBankAccounts.accountNumber,
      accountHolderName: farmerBankAccounts.accountHolderName,
      verificationId: farmerVerifications.id,
      verificationStatus: farmerVerifications.status,
      reviewNotes: farmerVerifications.reviewNotes,
      identityReviewNote: farmerVerifications.identityReviewNote,
      farmReviewNote: farmerVerifications.farmReviewNote,
      profileReviewNote: farmerVerifications.profileReviewNote,
      reviewedAt: farmerVerifications.reviewedAt,
    })
    .from(userProfiles)
    .leftJoin(farmerProfiles, eq(userProfiles.userId, farmerProfiles.farmerId))
    .leftJoin(farmerStores, eq(userProfiles.userId, farmerStores.farmerId))
    .leftJoin(farmerBankAccounts, eq(userProfiles.userId, farmerBankAccounts.farmerId))
    .leftJoin(farmerVerifications, eq(userProfiles.userId, farmerVerifications.farmerId))
    .where(eq(userProfiles.role, 'farmer'))
    .orderBy(desc(userProfiles.createdAt))

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? '-',
    organization: row.organization ?? undefined,
    farmerType: normalizeFarmerType(row.farmerType),
    primaryCommodities: normalizeCommodities(row.commodities),
    isVerifiedFarmer: row.isVerifiedFarmer,
    onboardingCompleted: Boolean(row.verificationId),
    verificationStatus: row.verificationStatus ?? (row.isVerifiedFarmer ? 'approved' : 'pending'),
    reviewNotes: row.reviewNotes ?? null,
    identityReviewNote: row.identityReviewNote ?? null,
    farmReviewNote: row.farmReviewNote ?? null,
    profileReviewNote: row.profileReviewNote ?? null,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    bankName: row.bankName ?? undefined,
    maskedAccountNumber: maskTrailingDigits(row.accountNumber),
    accountHolderName: row.accountHolderName ?? undefined,
    areaName: row.areaName ?? undefined,
    createdAt: row.createdAt.toISOString(),
  }))
}

export async function getAdminFarmerDocuments(
  adminId: string,
  farmerId: string
): Promise<AdminFarmerDocuments> {
  const db = getDb()
  const [verification] = await db
    .select()
    .from(farmerVerifications)
    .where(eq(farmerVerifications.farmerId, farmerId))
    .limit(1)

  if (!verification) {
    throw new ApiError(404, 'Berkas verifikasi petani tidak ditemukan', 'NOT_FOUND')
  }

  const expiresInSeconds = 120
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString()
  let identityDocumentUrl: string | null = null
  let farmPhotoUrl: string | null = null

  if (isR2Configured()) {
    const [idUrl, farmUrl] = await Promise.all([
      verification.identityObjectKey
        ? createSignedPrivateReadUrl(verification.identityObjectKey, expiresInSeconds)
        : Promise.resolve(null),
      verification.farmObjectKey
        ? createSignedPrivateReadUrl(verification.farmObjectKey, expiresInSeconds)
        : Promise.resolve(null),
    ])
    identityDocumentUrl = idUrl
    farmPhotoUrl = farmUrl
  }

  await db.insert(auditLogs).values({
    actorId: adminId,
    action: 'admin:view_farmer_documents',
    targetType: 'farmer_verification',
    targetId: verification.id,
    beforeState: null,
    afterState: { farmerId, expiresAt },
  })

  return {
    farmerId,
    verificationStatus: verification.status,
    maskedIdCardNumber: maskTrailingDigits(verification.idCardNumber) ?? '••••',
    identityDocumentUrl,
    farmPhotoUrl,
    expiresAt,
    reviewNotes: verification.reviewNotes ?? null,
    identityReviewNote: verification.identityReviewNote ?? null,
    farmReviewNote: verification.farmReviewNote ?? null,
    profileReviewNote: verification.profileReviewNote ?? null,
  }
}

function buildVerificationNotification(
  status: FarmerVerificationStatus,
  reviewNotes?: string | null
): { title: string; message: string } {
  if (status === 'approved') {
    return {
      title: 'Akun petani terverifikasi',
      message: 'Selamat! Akun petani Anda telah disetujui dan siap menerbitkan penawaran.',
    }
  }
  if (status === 'revision_needed') {
    return {
      title: 'Perlu perbaikan berkas verifikasi',
      message: reviewNotes
        ? `Admin meminta revisi pada pengajuan Anda: ${reviewNotes}`
        : 'Admin meminta perbaikan pada bagian tertentu pengajuan verifikasi Anda.',
    }
  }
  if (status === 'under_review') {
    return {
      title: 'Pengajuan verifikasi sedang ditinjau',
      message: 'Tim operasional sedang memeriksa kelengkapan dokumen verifikasi Anda.',
    }
  }
  return {
    title: 'Pengajuan verifikasi ditolak',
    message: reviewNotes
      ? `Pengajuan verifikasi belum dapat disetujui: ${reviewNotes}`
      : 'Pengajuan verifikasi Anda ditolak. Silakan periksa catatan peninjauan.',
  }
}

export async function verifyAdminFarmer(
  adminId: string,
  farmerId: string,
  body: VerifyAdminFarmerBodyDTO
): Promise<AdminFarmerItem> {
  const db = getDb()
  const now = new Date()
  const targetStatus: FarmerVerificationStatus =
    body.status ?? (body.isVerifiedFarmer ? 'approved' : 'rejected')
  const isVerified = targetStatus === 'approved'

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        userId: userProfiles.userId,
        isVerifiedFarmer: userProfiles.isVerifiedFarmer,
      })
      .from(userProfiles)
      .where(eq(userProfiles.userId, farmerId))
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Petani tidak ditemukan', 'NOT_FOUND')
    }

    const [existingVerification] = await tx
      .select({
        id: farmerVerifications.id,
        status: farmerVerifications.status,
      })
      .from(farmerVerifications)
      .where(eq(farmerVerifications.farmerId, farmerId))
      .limit(1)

    await tx
      .update(userProfiles)
      .set({ isVerifiedFarmer: isVerified, updatedAt: now })
      .where(eq(userProfiles.userId, farmerId))

    if (existingVerification) {
      await tx
        .update(farmerVerifications)
        .set({
          status: targetStatus,
          reviewerId: adminId,
          reviewNotes: body.reviewNotes ?? null,
          identityReviewNote: body.identityReviewNote ?? null,
          farmReviewNote: body.farmReviewNote ?? null,
          profileReviewNote: body.profileReviewNote ?? null,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(farmerVerifications.farmerId, farmerId))
    }

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: `admin:verification_${targetStatus}`,
      targetType: 'farmer',
      targetId: farmerId,
      beforeState: {
        isVerifiedFarmer: existing.isVerifiedFarmer,
        status: existingVerification?.status ?? null,
      },
      afterState: {
        isVerifiedFarmer: isVerified,
        status: targetStatus,
        hasNotes: Boolean(
          body.reviewNotes ||
          body.identityReviewNote ||
          body.farmReviewNote ||
          body.profileReviewNote
        ),
      },
    })
  })

  const notification = buildVerificationNotification(
    targetStatus,
    body.reviewNotes ?? body.identityReviewNote ?? body.farmReviewNote ?? body.profileReviewNote
  )

  await emitNotifications([
    {
      userId: farmerId,
      eventKey: `farmer:verify:${farmerId}:${targetStatus}:${now.getTime()}`,
      type: 'farmer_verification_update',
      title: notification.title,
      message: notification.message,
      href: '/dashboard/verifikasi',
    },
  ])

  await Promise.all([
    deleteKvKey(buildKvKey('farmers', 'store', farmerId)),
    deleteKvKey(buildKvKey('farmers', 'store-v2', farmerId)),
  ])

  const updatedItem = await fetchFarmerItemById(farmerId)
  if (!updatedItem) {
    throw new ApiError(404, 'Petani tidak ditemukan', 'NOT_FOUND')
  }
  return updatedItem
}
