import 'server-only'
import { and, eq } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { userAddresses, userPreferences, userProfiles } from '@/lib/db/schema'
import type {
  OwnerAddressDTO,
  OwnerProfileDTO,
  SaveAddressBodyDTO,
  UpdateProfileBodyDTO,
  VerifyPhoneBodyDTO,
} from './profile.dto'
import { findOwnedAddress, findOwnerAddresses, findOwnerProfile } from './profile.repository'

async function requireOwnerProfile(userId: string): Promise<OwnerProfileDTO> {
  const profile = await findOwnerProfile(userId)
  if (!profile) {
    throw new ApiError(404, 'Profil pengguna tidak ditemukan', 'NOT_FOUND')
  }
  return profile
}

export async function getOwnerProfile(userId: string): Promise<OwnerProfileDTO> {
  return requireOwnerProfile(userId)
}

export async function updateOwnerProfile(
  userId: string,
  body: UpdateProfileBodyDTO
): Promise<OwnerProfileDTO> {
  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    const profilePatch: Partial<typeof userProfiles.$inferInsert> = { updatedAt: now }
    if (body.name !== undefined) profilePatch.name = body.name
    if (body.phone !== undefined) profilePatch.phone = body.phone
    if (body.organization !== undefined) profilePatch.organization = body.organization
    if (body.avatarUrl !== undefined) profilePatch.avatarUrl = body.avatarUrl

    await tx.update(userProfiles).set(profilePatch).where(eq(userProfiles.userId, userId))

    if (!body.preferences) return

    const prefPatch: Partial<typeof userPreferences.$inferInsert> = { updatedAt: now }
    const notifyOrderUpdates =
      body.preferences.notifyOrderUpdates ?? body.preferences.orderStatusUpdates
    const notifyExpiringOffers =
      body.preferences.notifyExpiringOffers ?? body.preferences.harvestReminders
    const notifyPriceDrops = body.preferences.notifyPriceDrops ?? body.preferences.marketingEmails
    const notifyNeedsBoard =
      body.preferences.notifyNeedsBoard ?? body.preferences.showOrganizationOnReceipts
    const maxRadiusKm = body.preferences.maxRadiusKm ?? body.preferences.reminderRadiusKm

    if (notifyOrderUpdates !== undefined) prefPatch.notifyOrderUpdates = notifyOrderUpdates
    if (notifyExpiringOffers !== undefined) prefPatch.notifyExpiringOffers = notifyExpiringOffers
    if (notifyPriceDrops !== undefined) prefPatch.notifyPriceDrops = notifyPriceDrops
    if (notifyNeedsBoard !== undefined) prefPatch.notifyNeedsBoard = notifyNeedsBoard
    if (maxRadiusKm !== undefined) prefPatch.maxRadiusKm = maxRadiusKm
    if (body.preferences.preferredCategories !== undefined) {
      prefPatch.preferredCategories = body.preferences.preferredCategories
    }

    await tx
      .insert(userPreferences)
      .values({ userId, ...prefPatch })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: prefPatch,
      })
  })

  return requireOwnerProfile(userId)
}

export async function listOwnerAddresses(userId: string): Promise<OwnerAddressDTO[]> {
  return findOwnerAddresses(userId)
}

export async function saveOwnerAddress(
  userId: string,
  body: SaveAddressBodyDTO,
  existingAddressId?: string
): Promise<OwnerProfileDTO> {
  const targetId = existingAddressId ?? body.id
  if (targetId) {
    const existing = await findOwnedAddress(userId, targetId)
    if (!existing) {
      throw new ApiError(404, 'Alamat tidak ditemukan', 'NOT_FOUND')
    }
  }

  const db = getDb()
  const now = new Date()
  const currentAddresses = await findOwnerAddresses(userId)
  const shouldBeDefault = Boolean(body.setAsDefault || currentAddresses.length === 0)

  await db.transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx
        .update(userAddresses)
        .set({ isDefault: false, updatedAt: now })
        .where(eq(userAddresses.userId, userId))
    }

    if (targetId) {
      await tx
        .update(userAddresses)
        .set({
          label: body.label,
          areaName: body.areaName,
          fullAddress: body.fullAddress,
          latitude: body.latitude,
          longitude: body.longitude,
          notes: body.notes ?? null,
          isDefault: shouldBeDefault,
          updatedAt: now,
        })
        .where(and(eq(userAddresses.id, targetId), eq(userAddresses.userId, userId)))
      return
    }

    await tx.insert(userAddresses).values({
      userId,
      label: body.label,
      areaName: body.areaName,
      fullAddress: body.fullAddress,
      latitude: body.latitude,
      longitude: body.longitude,
      notes: body.notes ?? null,
      isDefault: shouldBeDefault,
    })
  })

  return requireOwnerProfile(userId)
}

export async function deleteOwnerAddress(
  userId: string,
  addressId: string
): Promise<OwnerProfileDTO> {
  const existing = await findOwnedAddress(userId, addressId)
  if (!existing) {
    throw new ApiError(404, 'Alamat tidak ditemukan', 'NOT_FOUND')
  }

  const db = getDb()
  await db
    .delete(userAddresses)
    .where(and(eq(userAddresses.id, addressId), eq(userAddresses.userId, userId)))

  if (existing.isDefault) {
    const remaining = await findOwnerAddresses(userId)
    if (remaining[0]) {
      await db
        .update(userAddresses)
        .set({ isDefault: true, updatedAt: new Date() })
        .where(and(eq(userAddresses.id, remaining[0].id), eq(userAddresses.userId, userId)))
    }
  }

  return requireOwnerProfile(userId)
}

export async function verifyOwnerPhone(
  userId: string,
  body: VerifyPhoneBodyDTO
): Promise<OwnerProfileDTO> {
  const db = getDb()
  await db
    .update(userProfiles)
    .set({
      phone: body.phone,
      phoneVerified: true,
      updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, userId))

  return requireOwnerProfile(userId)
}
