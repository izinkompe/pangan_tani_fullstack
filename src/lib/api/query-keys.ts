export const queryKeys = {
  favorites: ['favorites'] as const,
  favoriteLists: ['favorites', 'lists'] as const,
  auth: {
    me: ['auth', 'me'] as const,
  },
  profile: {
    detail: ['profile'] as const,
    addresses: ['profile', 'addresses'] as const,
  },
  offers: {
    all: ['offers'] as const,
    lists: () => [...queryKeys.offers.all, 'list'] as const,
    list: (params?: Record<string, unknown>) => [...queryKeys.offers.lists(), params] as const,
    details: () => [...queryKeys.offers.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.offers.details(), id] as const,
    expiringSoon: () => [...queryKeys.offers.all, 'expiring-soon'] as const,
    farmerOffers: (params?: Record<string, unknown>) =>
      [...queryKeys.offers.all, 'farmer', params] as const,
  },
  orders: {
    all: ['orders'] as const,
    lists: () => [...queryKeys.orders.all, 'list'] as const,
    list: (params?: Record<string, unknown>) => [...queryKeys.orders.lists(), params] as const,
    details: () => [...queryKeys.orders.all, 'detail'] as const,
    detail: (id: string, userId?: string) => [...queryKeys.orders.details(), id, userId] as const,
  },
  complaints: {
    all: ['complaints'] as const,
    list: (userId?: string, orderId?: string) => ['complaints', userId, orderId] as const,
  },
  payments: {
    detail: (orderId: string, userId?: string) => ['payments', orderId, userId] as const,
    adminQueue: (params?: Record<string, unknown>) => ['payments', 'admin-queue', params] as const,
  },
  verifications: {
    farmerStatus: ['verifications', 'farmer-status'] as const,
    adminQueue: (params?: Record<string, unknown>) =>
      ['verifications', 'admin-queue', params] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (userId?: string) => [...queryKeys.notifications.all, 'list', userId] as const,
    unreadCount: () => [...queryKeys.notifications.all, 'unread-count'] as const,
  },
  needsBoard: {
    all: ['needs-board'] as const,
    list: (params?: Record<string, unknown>) =>
      [...queryKeys.needsBoard.all, 'list', params] as const,
    detail: (id: string) => [...queryKeys.needsBoard.all, 'detail', id] as const,
  },
  farmers: {
    all: ['farmers'] as const,
    detail: (farmerId: string, userId?: string) =>
      [...queryKeys.farmers.all, 'detail', farmerId, userId] as const,
    reviews: (farmerId: string) => [...queryKeys.farmers.all, 'reviews', farmerId] as const,
  },
  farmerManagement: {
    store: (farmerId?: string) => ['farmer-management', 'store', farmerId] as const,
    bankAccount: (farmerId?: string) => ['farmer-management', 'bank-account', farmerId] as const,
    reviews: (farmerId?: string) => ['farmer-management', 'reviews', farmerId] as const,
    farms: (farmerId?: string) => ['farmer-management', 'farms', farmerId] as const,
    farm: (farmId: string, farmerId?: string) =>
      ['farmer-management', 'farm', farmId, farmerId] as const,
    offers: (farmerId?: string) => ['farmer-management', 'offers', farmerId] as const,
    offer: (offerId: string, farmerId?: string) =>
      ['farmer-management', 'offer', offerId, farmerId] as const,
    harvestLots: (farmerId?: string) => ['farmer-management', 'harvest-lots', farmerId] as const,
    harvestLot: (lotId: string, farmerId?: string) =>
      ['farmer-management', 'harvest-lot', lotId, farmerId] as const,
    complaints: (farmerId?: string, orderId?: string) =>
      ['farmer-management', 'complaints', farmerId, orderId] as const,
    distributionReport: (
      farmerId?: string,
      params?: { from?: string; to?: string; farmId?: string }
    ) => ['farmer-management', 'distribution-report', farmerId, params] as const,
    earningsSummary: (farmerId?: string, params?: { from?: string; to?: string }) =>
      ['farmer-management', 'earnings-summary', farmerId, params] as const,
    payoutHistory: (farmerId?: string) =>
      ['farmer-management', 'payout-history', farmerId] as const,
  },
  admin: {
    overview: ['admin', 'overview'] as const,
    farmers: ['admin', 'farmers'] as const,
    farmerDocuments: (farmerId: string) => ['admin', 'farmer-documents', farmerId] as const,
    offers: ['admin', 'offers'] as const,
    orders: (params?: Record<string, unknown>) => ['admin', 'orders', params] as const,
    orderDetail: (orderId: string) => ['admin', 'order-detail', orderId] as const,
    users: (params?: Record<string, unknown>) => ['admin', 'users', params] as const,
    auditLogs: (params?: Record<string, unknown>) => ['admin', 'audit-logs', params] as const,
    payments: (params?: Record<string, unknown>) => ['admin', 'payments', params] as const,
    paymentDetail: (paymentId: string) => ['admin', 'payment-detail', paymentId] as const,
    complaints: (params?: Record<string, unknown>) => ['admin', 'complaints', params] as const,
    complaintDetail: (complaintId: string) => ['admin', 'complaint-detail', complaintId] as const,
    refunds: ['admin', 'refunds'] as const,
    disputes: (params?: Record<string, unknown>) => ['admin', 'disputes', params] as const,
    stats: (params?: Record<string, unknown>) => ['admin', 'stats', params] as const,
    carbonFactors: ['admin', 'carbon-factors'] as const,
  },
}
