import 'server-only'
import { and, desc, eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  farmerProfiles,
  neonAuthUser,
  userAddresses,
  userPreferences,
  userProfiles,
} from '@/lib/db/schema'
import { ReminderRadiusSchema, type AccountPreferences } from '@/types/api/auth'
import type { OwnerAddressDTO, OwnerProfileDTO } from './profile.dto'

const PROFILE_PROJECTION = {
  id: userProfiles.userId,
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
}

const ADDRESS_PROJECTION = {
  id: userAddresses.id,
  label: userAddresses.label,
  areaName: userAddresses.areaName,
  fullAddress: userAddresses.fullAddress,
  latitude: userAddresses.latitude,
  longitude: userAddresses.longitude,
  isDefault: userAddresses.isDefault,
  notes: userAddresses.notes,
}

const PREFERENCES_PROJECTION = {
  notifyExpiringOffers: userPreferences.notifyExpiringOffers,
  notifyPriceDrops: userPreferences.notifyPriceDrops,
  notifyOrderUpdates: userPreferences.notifyOrderUpdates,
  notifyNeedsBoard: userPreferences.notifyNeedsBoard,
  preferredCategories: userPreferences.preferredCategories,
  maxRadiusKm: userPreferences.maxRadiusKm,
}

function mapAddressRow(row: {
  id: string
  label: string
  areaName: string
  fullAddress: string
  latitude: number
  longitude: number
  isDefault: boolean
  notes: string | null
}): OwnerAddressDTO {
  return {
    id: row.id,
    label: row.label,
    areaName: row.areaName,
    fullAddress: row.fullAddress,
    latitude: row.latitude,
    longitude: row.longitude,
    isDefault: row.isDefault,
    notes: row.notes ?? undefined,
  }
}

function mapPreferencesRow(row: {
  notifyExpiringOffers: boolean
  notifyPriceDrops: boolean
  notifyOrderUpdates: boolean
  notifyNeedsBoard: boolean
  maxRadiusKm: number
}): AccountPreferences {
  const parsedRadius = ReminderRadiusSchema.safeParse(row.maxRadiusKm)
  return {
    orderStatusUpdates: row.notifyOrderUpdates,
    harvestReminders: row.notifyExpiringOffers,
    reminderRadiusKm: parsedRadius.success ? parsedRadius.data : 25,
    marketingEmails: row.notifyPriceDrops,
    showOrganizationOnReceipts: row.notifyNeedsBoard,
  }
}

export async function findOwnerAddresses(userId: string): Promise<OwnerAddressDTO[]> {
  const db = getDb()
  const rows = await db
    .select(ADDRESS_PROJECTION)
    .from(userAddresses)
    .where(eq(userAddresses.userId, userId))
    .orderBy(desc(userAddresses.isDefault), desc(userAddresses.updatedAt))
  return rows.map(mapAddressRow)
}

export async function findOwnerPreferences(
  userId: string
): Promise<AccountPreferences | undefined> {
  const db = getDb()
  const rows = await db
    .select(PREFERENCES_PROJECTION)
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1)
  return rows[0] ? mapPreferencesRow(rows[0]) : undefined
}

export async function findOwnerProfile(userId: string): Promise<OwnerProfileDTO | null> {
  const db = getDb()
  const [profileRows, addresses, preferences, authUserRows, farmerProfileRows] = await Promise.all([
    db
      .select(PROFILE_PROJECTION)
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1),
    findOwnerAddresses(userId),
    findOwnerPreferences(userId),
    db
      .select({ emailVerified: neonAuthUser.emailVerified })
      .from(neonAuthUser)
      .where(eq(neonAuthUser.id, userId))
      .limit(1),
    db
      .select({ farmerId: farmerProfiles.farmerId })
      .from(farmerProfiles)
      .where(eq(farmerProfiles.farmerId, userId))
      .limit(1),
  ])

  const profile = profileRows[0]
  if (!profile) return null
  const isEmailVerified = authUserRows[0]?.emailVerified ?? false
  return {
    id: profile.id,
    role: profile.role,
    name: profile.name,
    email: profile.email,
    phone: profile.phone ?? '',
    isEmailVerified,
    emailVerifiedAt: isEmailVerified ? profile.updatedAt.toISOString() : null,
    isPhoneVerified: profile.phoneVerified,
    organization: profile.organization ?? undefined,
    avatarUrl: profile.avatarUrl ?? undefined,
    isVerifiedFarmer: profile.isVerifiedFarmer,
    onboardingCompleted: profile.role === 'farmer' ? Boolean(farmerProfileRows[0]) : true,
    addresses,
    preferences,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  }
}

export async function findOwnedAddress(
  userId: string,
  addressId: string
): Promise<OwnerAddressDTO | null> {
  const db = getDb()
  const rows = await db
    .select(ADDRESS_PROJECTION)
    .from(userAddresses)
    .where(and(eq(userAddresses.id, addressId), eq(userAddresses.userId, userId)))
    .limit(1)
  return rows[0] ? mapAddressRow(rows[0]) : null
}
