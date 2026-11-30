'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import {
  AdminAuditLogListResponseSchema,
  AdminComplaintDetailSchema,
  AdminComplaintItemSchema,
  AdminDetailedDistributionStatsSchema,
  AdminExportPreviewSchema,
  AdminFarmerDocumentsSchema,
  AdminFarmerItemSchema,
  AdminOfferModerationItemSchema,
  AdminOrderDetailSchema,
  AdminOrderItemSchema,
  AdminOverviewSchema,
  AdminPaymentDetailSchema,
  AdminPaymentItemSchema,
  AdminPaymentReconcileResponseSchema,
  AdminRefundItemSchema,
  AdminUserItemSchema,
  CarbonFactorSchema,
  type AdminAuditLogListResponse,
  type AdminComplaintDetail,
  type AdminComplaintItem,
  type AdminDetailedDistributionStats,
  type AdminExportPreview,
  type AdminFarmerDocuments,
  type AdminFarmerItem,
  type AdminOfferModerationItem,
  type AdminOrderDetail,
  type AdminOrderItem,
  type AdminOverview,
  type AdminPaymentDetail,
  type AdminPaymentItem,
  type AdminPaymentReconcileResponse,
  type AdminRefundItem,
  type AdminUserItem,
  type CarbonFactor,
  type VerifyFarmerRequest,
} from '@/types/api/admin'
import { useCurrentUser } from './use-auth'

function toQueryString(params?: Record<string, unknown>): string {
  if (!params) return ''
  const searchParams = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== 'all' && v !== '') {
      searchParams.set(k, String(v))
    }
  }
  const str = searchParams.toString()
  return str ? `?${str}` : ''
}

export function useAdminOverview() {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.overview,
    queryFn: () => apiClient<AdminOverview>('/api/admin/overview', AdminOverviewSchema),
    enabled: user?.role === 'admin',
    staleTime: 30 * 1000,
  })
}

export function useDistributionStats(params?: {
  dateFrom?: string
  dateTo?: string
  category?: string
  area?: string
}) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.stats(params),
    queryFn: () =>
      apiClient<AdminDetailedDistributionStats>(
        `/api/admin/stats/distribution${toQueryString(params)}`,
        AdminDetailedDistributionStatsSchema
      ),
    enabled: user?.role === 'admin',
    staleTime: 60 * 1000,
  })
}

export function useAdminStatsExportPreview(
  params?: {
    dateFrom?: string
    dateTo?: string
    category?: string
    area?: string
  },
  enabled = true
) {
  const { data: user } = useCurrentUser()
  const qs = toQueryString({ ...params, format: 'preview' })

  return useQuery({
    queryKey: ['admin', 'stats-export-preview', params] as const,
    queryFn: () =>
      apiClient<AdminExportPreview>(`/api/admin/stats/export${qs}`, AdminExportPreviewSchema),
    enabled: Boolean(enabled && user?.role === 'admin'),
    staleTime: 30 * 1000,
  })
}

export function useCarbonFactors() {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.carbonFactors,
    queryFn: () =>
      apiClient<CarbonFactor[]>('/api/admin/stats/carbon-factors', z.array(CarbonFactorSchema)),
    enabled: user?.role === 'admin',
    staleTime: 5 * 60 * 1000,
  })
}

export function useAdminFarmers() {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.farmers,
    queryFn: () =>
      apiClient<AdminFarmerItem[]>('/api/admin/farmers', z.array(AdminFarmerItemSchema)),
    enabled: user?.role === 'admin',
    staleTime: 30 * 1000,
  })
}

export function useAdminFarmerDocuments(farmerId: string | null | undefined, enabled = true) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.farmerDocuments(farmerId ?? ''),
    queryFn: () =>
      apiClient<AdminFarmerDocuments>(
        `/api/admin/farmers/${encodeURIComponent(farmerId ?? '')}/documents`,
        AdminFarmerDocumentsSchema
      ),
    enabled: Boolean(farmerId) && enabled && user?.role === 'admin',
    staleTime: 60 * 1000,
  })
}

export function useVerifyAdminFarmer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ farmerId, body }: { farmerId: string; body: VerifyFarmerRequest }) =>
      apiClient<AdminFarmerItem>(
        `/api/admin/farmers/${encodeURIComponent(farmerId)}/verify`,
        AdminFarmerItemSchema,
        { method: 'PATCH', body: JSON.stringify(body) }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.farmers })
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview })
    },
  })
}

export function useAdminOffers() {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.offers,
    queryFn: () =>
      apiClient<AdminOfferModerationItem[]>(
        '/api/admin/offers',
        z.array(AdminOfferModerationItemSchema)
      ),
    enabled: user?.role === 'admin',
    staleTime: 30 * 1000,
  })
}

export function useModerateAdminOffer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      offerId,
      status,
      reason,
    }: {
      offerId: string
      status: 'active' | 'closed'
      reason?: string
    }) =>
      apiClient<AdminOfferModerationItem>(
        `/api/admin/offers/${encodeURIComponent(offerId)}/status`,
        AdminOfferModerationItemSchema,
        { method: 'PATCH', body: JSON.stringify({ status, reason }) }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.offers })
      queryClient.invalidateQueries({ queryKey: queryKeys.offers.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview })
    },
  })
}

export function useAdminPayments(params?: { status?: string; query?: string }) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.payments(params),
    queryFn: () =>
      apiClient<AdminPaymentItem[]>(
        `/api/admin/payments${toQueryString(params)}`,
        z.array(AdminPaymentItemSchema)
      ),
    enabled: user?.role === 'admin',
    staleTime: 30 * 1000,
  })
}

export function useAdminPaymentDetail(paymentId: string | null | undefined, enabled = true) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.paymentDetail(paymentId ?? ''),
    queryFn: () =>
      apiClient<AdminPaymentDetail>(
        `/api/admin/payments/${encodeURIComponent(paymentId ?? '')}`,
        AdminPaymentDetailSchema
      ),
    enabled: Boolean(paymentId) && enabled && user?.role === 'admin',
    staleTime: 15 * 1000,
  })
}

export function useReconcileAdminPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (paymentId: string) =>
      apiClient<AdminPaymentReconcileResponse>(
        `/api/admin/payments/${encodeURIComponent(paymentId)}/reconcile`,
        AdminPaymentReconcileResponseSchema,
        { method: 'POST' }
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] })
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.paymentDetail(data.paymentId),
      })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview })
    },
  })
}

export function useAdminOrders(params?: {
  status?: string
  anomalyOnly?: boolean
  query?: string
}) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.orders(params),
    queryFn: () =>
      apiClient<AdminOrderItem[]>(
        `/api/admin/orders${toQueryString(params)}`,
        z.array(AdminOrderItemSchema)
      ),
    enabled: user?.role === 'admin',
    staleTime: 30 * 1000,
  })
}

export function useAdminOrderDetail(orderId: string | null | undefined, enabled = true) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.orderDetail(orderId ?? ''),
    queryFn: () =>
      apiClient<AdminOrderDetail>(
        `/api/admin/orders/${encodeURIComponent(orderId ?? '')}`,
        AdminOrderDetailSchema
      ),
    enabled: Boolean(orderId) && enabled && user?.role === 'admin',
    staleTime: 15 * 1000,
  })
}

export function useAdminComplaints(params?: {
  status?: string
  type?: string
  query?: string
  limit?: number
  offset?: number
}) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.complaints(params),
    queryFn: () =>
      apiClient<AdminComplaintItem[]>(
        `/api/admin/complaints${toQueryString(params)}`,
        z.array(AdminComplaintItemSchema)
      ),
    enabled: user?.role === 'admin',
    staleTime: 15 * 1000,
  })
}

export function useAdminComplaintDetail(complaintId: string | null | undefined, enabled = true) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.complaintDetail(complaintId ?? ''),
    queryFn: () =>
      apiClient<AdminComplaintDetail>(
        `/api/admin/complaints/${encodeURIComponent(complaintId ?? '')}`,
        AdminComplaintDetailSchema
      ),
    enabled: Boolean(complaintId) && enabled && user?.role === 'admin',
    staleTime: 15 * 1000,
  })
}

export function useUpdateAdminComplaint() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      complaintId,
      status,
      resolutionNote,
      requiresRefund,
    }: {
      complaintId: string
      status: 'in_investigation' | 'resolved' | 'closed'
      resolutionNote?: string
      requiresRefund?: boolean
    }) =>
      apiClient<AdminComplaintItem>(
        `/api/admin/complaints/${encodeURIComponent(complaintId)}`,
        AdminComplaintItemSchema,
        {
          method: 'PATCH',
          body: JSON.stringify({ status, resolutionNote, requiresRefund }),
        }
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'complaints'] })
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.complaintDetail(data.id),
      })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview })
    },
  })
}

export function useAdminRefunds() {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.refunds,
    queryFn: () =>
      apiClient<AdminRefundItem[]>('/api/admin/refunds', z.array(AdminRefundItemSchema)),
    enabled: user?.role === 'admin',
    staleTime: 30 * 1000,
  })
}

export function useCreateAdminRefund() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      orderId: string
      complaintId?: string
      amount: number
      reason: string
      refundMethod?: 'gateway' | 'manual_transfer'
    }) =>
      apiClient<AdminRefundItem>('/api/admin/refunds', AdminRefundItemSchema, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.refunds })
      queryClient.invalidateQueries({ queryKey: ['admin', 'complaints'] })
      if (data.complaintId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.admin.complaintDetail(data.complaintId),
        })
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview })
    },
  })
}

export function useConfirmAdminRefund() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      refundId,
      referenceCode,
      note,
    }: {
      refundId: string
      referenceCode?: string
      note?: string
    }) =>
      apiClient<AdminRefundItem>(
        `/api/admin/refunds/${encodeURIComponent(refundId)}/confirm`,
        AdminRefundItemSchema,
        {
          method: 'POST',
          body: JSON.stringify({ referenceCode, note }),
        }
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.refunds })
      queryClient.invalidateQueries({ queryKey: ['admin', 'complaints'] })
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.complaintDetail(data.complaintId),
      })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview })
    },
  })
}

export function useAdminUsers(params?: { role?: string; query?: string }) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.users(params),
    queryFn: () =>
      apiClient<AdminUserItem[]>(
        `/api/admin/users${toQueryString(params)}`,
        z.array(AdminUserItemSchema)
      ),
    enabled: user?.role === 'admin',
    staleTime: 30 * 1000,
  })
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      userId,
      role,
      reason,
    }: {
      userId: string
      role: 'admin' | 'farmer' | 'buyer'
      reason: string
    }) =>
      apiClient<AdminUserItem>(
        `/api/admin/users/${encodeURIComponent(userId)}/role`,
        AdminUserItemSchema,
        {
          method: 'PATCH',
          body: JSON.stringify({ role, reason }),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview })
    },
  })
}

export function useAdminAuditLogs(params?: {
  action?: string
  targetType?: string
  actorId?: string
  dateFrom?: string
  dateTo?: string
  limit?: number
  offset?: number
}) {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.admin.auditLogs(params),
    queryFn: () =>
      apiClient<AdminAuditLogListResponse>(
        `/api/admin/audit-logs${toQueryString(params)}`,
        AdminAuditLogListResponseSchema
      ),
    enabled: user?.role === 'admin',
    staleTime: 15 * 1000,
  })
}
