import { describe, expect, test } from 'bun:test'
import {
  AdminAuditLogQuerySchema,
  AdminUserIdParamsSchema,
  UpdateAdminUserRoleBodySchema,
} from './admin.dto'
import {
  AdminAuditLogItemSchema,
  AdminAuditLogListResponseSchema,
  AdminUserItemSchema,
} from '@/types/api/admin'

describe('admin users and audit log DTOs', () => {
  test('AdminUserIdParamsSchema validates uuid format', () => {
    const valid = AdminUserIdParamsSchema.safeParse({
      userId: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(valid.success).toBe(true)

    const invalid = AdminUserIdParamsSchema.safeParse({
      userId: 'not-a-valid-uuid',
    })
    expect(invalid.success).toBe(false)
  })

  test('UpdateAdminUserRoleBodySchema enforces role enum and reason length', () => {
    const valid = UpdateAdminUserRoleBodySchema.safeParse({
      role: 'admin',
      reason: 'Penugasan supervisor logistik dan verifikasi petani',
    })
    expect(valid.success).toBe(true)

    const shortReason = UpdateAdminUserRoleBodySchema.safeParse({
      role: 'admin',
      reason: 'pendek',
    })
    expect(shortReason.success).toBe(false)

    const invalidRole = UpdateAdminUserRoleBodySchema.safeParse({
      role: 'superman',
      reason: 'Penugasan role tidak valid untuk pengujian',
    })
    expect(invalidRole.success).toBe(false)
  })

  test('AdminAuditLogQuerySchema applies defaults and validates filters', () => {
    const defaultQuery = AdminAuditLogQuerySchema.parse({})
    expect(defaultQuery.limit).toBe(20)
    expect(defaultQuery.offset).toBe(0)

    const filtered = AdminAuditLogQuerySchema.parse({
      action: 'user_role_updated',
      targetType: 'user',
      actorId: '123e4567-e89b-12d3-a456-426614174000',
      limit: '50',
      offset: '10',
    })
    expect(filtered.action).toBe('user_role_updated')
    expect(filtered.targetType).toBe('user')
    expect(filtered.limit).toBe(50)
    expect(filtered.offset).toBe(10)
  })

  test('AdminAuditLogItemSchema and response schema validate state diffs', () => {
    const validLog = AdminAuditLogItemSchema.safeParse({
      id: '123e4567-e89b-12d3-a456-426614174001',
      actorId: '123e4567-e89b-12d3-a456-426614174000',
      actorName: 'Admin Operasional',
      actorEmail: 'admin@pangantani.com',
      action: 'user_role_updated',
      targetType: 'user',
      targetId: '123e4567-e89b-12d3-a456-426614174002',
      beforeState: { role: 'buyer' },
      afterState: { role: 'admin', reason: 'Penugasan peran baru' },
      createdAt: '2026-11-28T10:00:00.000Z',
    })
    expect(validLog.success).toBe(true)

    const validList = AdminAuditLogListResponseSchema.safeParse({
      items: [validLog.data],
      total: 1,
    })
    expect(validList.success).toBe(true)
  })

  test('AdminUserItemSchema supports activity counts', () => {
    const validUser = AdminUserItemSchema.safeParse({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Budi Santoso',
      email: 'budi@kelompoktani.id',
      phone: '081234567890',
      role: 'farmer',
      organization: 'Kelompok Tani Subur',
      isVerifiedFarmer: true,
      orderCount: 0,
      offerCount: 12,
      createdAt: '2026-11-28T10:00:00.000Z',
    })
    expect(validUser.success).toBe(true)
  })
})
