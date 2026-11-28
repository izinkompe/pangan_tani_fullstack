'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/lib/api/client'
import {
  NotificationListResponseSchema,
  NotificationResponseSchema,
} from '@/lib/api/notification-response'
import { queryKeys } from '@/lib/api/query-keys'
import type { Notification } from '@/types/api/notifications'

import { useCurrentUser } from './use-auth'

export function useNotifications() {
  const { data: user } = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.notifications.list(user?.id),
    queryFn: () => apiClient<Notification[]>('/api/notifications', NotificationListResponseSchema),
    enabled: Boolean(user),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
    refetchIntervalInBackground: false,
  })
}

export function useUnreadNotificationsCount() {
  const { data: notifications = [] } = useNotifications()
  return notifications.filter((notif) => !notif.isRead).length
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      apiClient<Notification>('/api/notifications/' + id + '/read', NotificationResponseSchema, {
        method: 'PATCH',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiClient('/api/notifications/read-all', z.object({ success: z.boolean() }), {
        method: 'PATCH',
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.notifications.all }),
  })
}
