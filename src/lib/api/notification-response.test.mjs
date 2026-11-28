import { describe, expect, test } from 'bun:test'
import { NotificationListResponseSchema, NotificationResponseSchema } from './notification-response'

describe('Notification response normalization', () => {
  test('parses paginated OwnerNotificationsPageDTO and maps href to link', () => {
    const parsed = NotificationListResponseSchema.parse({
      items: [
        {
          id: 'notif-1',
          type: 'order_update',
          title: 'Pesanan diperbarui',
          message: 'Pesanan Anda siap diambil',
          href: '/pesanan/123',
          isRead: false,
          createdAt: '2026-11-28T00:00:00.000Z',
        },
        {
          id: 'notif-2',
          type: 'system_alert',
          title: 'Info sistem',
          message: 'Pembaruan sistem selesai',
          href: null,
          isRead: true,
          createdAt: '2026-11-28T01:00:00.000Z',
        },
      ],
      nextCursor: null,
      unreadCount: 1,
    })

    expect(parsed).toEqual([
      {
        id: 'notif-1',
        userId: '',
        type: 'order_update',
        title: 'Pesanan diperbarui',
        message: 'Pesanan Anda siap diambil',
        link: '/pesanan/123',
        isRead: false,
        createdAt: '2026-11-28T00:00:00.000Z',
      },
      {
        id: 'notif-2',
        userId: '',
        type: 'system_alert',
        title: 'Info sistem',
        message: 'Pembaruan sistem selesai',
        link: undefined,
        isRead: true,
        createdAt: '2026-11-28T01:00:00.000Z',
      },
    ])
  })

  test('parses legacy bare array format', () => {
    const parsed = NotificationListResponseSchema.parse([
      {
        id: 'notif-3',
        userId: 'usr-1',
        type: 'payment_verified',
        title: 'Pembayaran terverifikasi',
        message: 'Transfer diverifikasi',
        link: '/pesanan/456',
        isRead: false,
        createdAt: '2026-11-28T02:00:00.000Z',
      },
    ])

    expect(parsed).toEqual([
      {
        id: 'notif-3',
        userId: 'usr-1',
        type: 'payment_verified',
        title: 'Pembayaran terverifikasi',
        message: 'Transfer diverifikasi',
        link: '/pesanan/456',
        isRead: false,
        createdAt: '2026-11-28T02:00:00.000Z',
      },
    ])
  })

  test('parses single OwnerNotificationDTO for mark-as-read response', () => {
    const parsed = NotificationResponseSchema.parse({
      id: 'notif-4',
      type: 'schedule_proposal',
      title: 'Usulan jadwal',
      message: 'Petani mengusulkan jadwal baru',
      href: '/pesanan/789',
      isRead: true,
      createdAt: '2026-11-28T03:00:00.000Z',
    })

    expect(parsed).toEqual({
      id: 'notif-4',
      userId: '',
      type: 'schedule_proposal',
      title: 'Usulan jadwal',
      message: 'Petani mengusulkan jadwal baru',
      link: '/pesanan/789',
      isRead: true,
      createdAt: '2026-11-28T03:00:00.000Z',
    })
  })
})
