import { describe, expect, test } from 'bun:test'
import { VerifyAdminFarmerBodySchema } from './admin.dto'
import { AdminFarmerDocumentsSchema, AdminOverviewSchema } from '@/types/api/admin'

describe('admin verification DTO and schemas', () => {
  test('VerifyAdminFarmerBodySchema requires notes for revision_needed and rejected', () => {
    const revNoNote = VerifyAdminFarmerBodySchema.safeParse({ status: 'revision_needed' })
    expect(revNoNote.success).toBe(false)

    const rejNoNote = VerifyAdminFarmerBodySchema.safeParse({ status: 'rejected' })
    expect(rejNoNote.success).toBe(false)

    const revWithSectionNote = VerifyAdminFarmerBodySchema.safeParse({
      status: 'revision_needed',
      identityReviewNote: 'Foto KTP buram pada bagian NIK',
    })
    expect(revWithSectionNote.success).toBe(true)

    const approved = VerifyAdminFarmerBodySchema.safeParse({ status: 'approved' })
    expect(approved.success).toBe(true)
  })

  test('AdminFarmerDocumentsSchema validates signed preview payload', () => {
    const parsed = AdminFarmerDocumentsSchema.safeParse({
      farmerId: '11111111-1111-4111-8111-111111111111',
      verificationStatus: 'pending',
      maskedIdCardNumber: '•••• 1234',
      identityDocumentUrl: null,
      farmPhotoUrl: null,
      expiresAt: new Date().toISOString(),
      reviewNotes: null,
      identityReviewNote: null,
      farmReviewNote: null,
      profileReviewNote: null,
    })
    expect(parsed.success).toBe(true)
  })

  test('AdminOverviewSchema validates operational overview payload', () => {
    const parsed = AdminOverviewSchema.safeParse({
      kpis: {
        totalRescuedFoodKg: 120.5,
        totalDistributedWeightKg: 120.5,
        totalCompletedTransactions: 14,
        verifiedFarmersCount: 6,
        pendingVerificationsCount: 2,
        revisionNeededCount: 1,
        pendingPaymentsCount: 3,
        activeOrdersCount: 5,
        openComplaintsCount: 1,
      },
      priorityQueue: [
        {
          id: 'ver-1',
          kind: 'verification',
          title: 'Kebun Subur',
          subtitle: 'Pengajuan verifikasi oleh Budi',
          status: 'pending',
          createdAt: new Date().toISOString(),
          ageHours: 4.5,
          href: '/dashboard/admin/verifikasi?status=pending',
        },
      ],
      gatewayHealth: {
        provider: 'Midtrans Snap & Penyimpanan R2',
        status: 'connected',
        lastCheckedAt: new Date().toISOString(),
        message: 'Koneksi database aktif.',
      },
      activityFeed: [],
    })
    expect(parsed.success).toBe(true)
  })
})
