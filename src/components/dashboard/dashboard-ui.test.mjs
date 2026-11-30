import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const DASHBOARD_DIR = join(import.meta.dir)
const FARMER_SUBDIR = join(DASHBOARD_DIR, 'farmer')
const ADMIN_SUBDIR = join(DASHBOARD_DIR, 'admin')

function readDashboardFile(filename) {
  return readFileSync(join(DASHBOARD_DIR, filename), 'utf8')
}

function readFarmerSubFile(filename) {
  return readFileSync(join(FARMER_SUBDIR, filename), 'utf8')
}

function readAdminSubFile(filename) {
  return readFileSync(join(ADMIN_SUBDIR, filename), 'utf8')
}

describe('dashboard typography, responsive layout, and unslop-ui', () => {
  test('dashboard components do not regress to sub-14px text-xs', () => {
    const rootFiles = readdirSync(DASHBOARD_DIR).filter((file) => file.endsWith('.tsx'))
    const farmerFiles = readdirSync(FARMER_SUBDIR).filter((file) => file.endsWith('.tsx'))
    const adminFiles = readdirSync(ADMIN_SUBDIR).filter((file) => file.endsWith('.tsx'))

    for (const file of rootFiles) {
      expect(readDashboardFile(file)).not.toMatch(/\btext-xs\b/)
    }
    for (const file of farmerFiles) {
      expect(readFarmerSubFile(file)).not.toMatch(/\btext-xs\b/)
    }
    for (const file of adminFiles) {
      expect(readAdminSubFile(file)).not.toMatch(/\btext-xs\b/)
    }
  })

  test('dashboard shell, header, sidebar, and banner enforce touch targets and wrapping', () => {
    const header = readDashboardFile('dashboard-header.tsx')
    const userMenu = readDashboardFile('dashboard-user-menu.tsx')
    const pageHeader = readDashboardFile('dashboard-page-header.tsx')
    const sidebar = readDashboardFile('dashboard-sidebar.tsx')
    const shell = readDashboardFile('dashboard-shell.tsx')
    const banner = readDashboardFile('relaxed-auth-banner.tsx')

    expect(header).toContain('min-h-16')
    expect(header).toContain('SidebarTrigger')
    expect(header).toContain('HeaderNotificationsPopover')
    expect(header).toContain('DashboardUserMenu')

    expect(userMenu).toContain('touch-target')
    expect(userMenu).toContain('max-w-[calc(100vw-1.5rem)]')
    expect(userMenu).toContain('text-meta')
    expect(userMenu).toContain('icon-sm')
    expect(userMenu).toContain('/dashboard/profil')

    expect(pageHeader).toContain('BreadcrumbTrail')

    expect(sidebar).toContain('icon-sm')
    expect(sidebar).toContain('text-meta')

    expect(shell).toContain("SidebarInset className='min-w-0'")
    expect(banner).toContain('text-meta')
    expect(banner).toContain('flex-wrap')
  })

  test('overview and statistics cards use type-kpi, text-meta, and remove decorative module chrome', () => {
    const adminOverview = readDashboardFile('admin-overview.tsx')
    const operationalKpiCards = readAdminSubFile('operational-kpi-cards.tsx')
    const farmerOverview = readDashboardFile('farmer-overview.tsx')
    const orderActionCenter = readFarmerSubFile('order-action-center.tsx')
    const quickActions = readFarmerSubFile('quick-actions.tsx')
    const adminStatistik = readDashboardFile('admin-statistik-view.tsx')

    expect(adminOverview).toContain('OperationalKpiCards')
    expect(adminOverview).toContain('PriorityQueue')
    expect(adminOverview).toContain('GatewayHealthIndicator')
    expect(adminOverview).toContain('ActivityFeed')
    expect(operationalKpiCards).toContain('type-kpi')
    expect(operationalKpiCards).toContain('text-meta')
    expect(operationalKpiCards).toContain('Pangan Tersalurkan')
    expect(adminOverview).not.toContain('CardDescription>{item.description}')
    expect(adminOverview).not.toContain('Terverifikasi di platform PanganTani')

    expect(farmerOverview).toContain('OrderActionCenter')
    expect(farmerOverview).toContain('QuickActions')
    expect(orderActionCenter).toContain('Pusat Aksi Operasional')
    expect(quickActions).toContain('/dashboard/papan-kebutuhan')
    expect(farmerOverview).not.toContain('CardDescription>{item.description}')
    expect(farmerOverview).not.toContain('Siap dipesan pembeli')

    expect(adminStatistik).toContain('type-kpi')
    expect(adminStatistik).toContain('text-meta')
  })

  test('all five farmer management pages use responsive Table wrapper, TanStack Form, and Sheets or dedicated pages', () => {
    const dataTable = readFarmerSubFile('farmer-data-table.tsx')
    const store = readDashboardFile('farmer-store-view.tsx')
    const storeShowcase = readFarmerSubFile('store-showcase-table.tsx')
    const storeReviews = readFarmerSubFile('store-reviews-table.tsx')
    const farms = readDashboardFile('farmer-farms-view.tsx')
    const farmForm = readFarmerSubFile('farmer-farm-form-content.tsx')
    const offers = readDashboardFile('farmer-offers-view.tsx')
    const offerForm = readFarmerSubFile('farmer-offer-form-body.tsx')
    const orders = readDashboardFile('farmer-orders-view.tsx')
    const needs = readDashboardFile('farmer-needs-board-view.tsx')
    const formModules = [
      'store-profile-tab.tsx',
      'bank-account-sheet.tsx',
      'review-reply-sheet.tsx',
      'farmer-farm-form-content.tsx',
      'farmer-offer-form-body.tsx',
      'offer-stock-sheet.tsx',
      'order-action-forms.tsx',
      'need-response-sheet.tsx',
    ]

    for (const file of formModules) {
      expect(readFarmerSubFile(file)).toContain("from '@tanstack/react-form'")
    }

    expect(dataTable).toContain("from '@/components/ui/table'")
    expect(dataTable).toContain("responsiveLayout='scroll'")
    expect(dataTable).toContain('aria-sort')

    expect(store).toContain('w-full sm:w-auto')
    expect(storeShowcase).toContain('FarmerDataTable')
    expect(storeReviews).toContain('FarmerDataTable')

    expect(farms).toContain('icon-sm')
    expect(farms).toContain('max-h-[90dvh] overflow-y-auto')
    expect(farms).toContain('FarmerDataTable')
    expect(farms).not.toMatch(/<DialogDescription/)
    expect(farmForm).toContain("from '@tanstack/react-form'")

    expect(offers).toContain('DashboardPageHeader')
    expect(offers).toContain('FarmerDataTable')
    expect(offerForm).toContain("from '@tanstack/react-form'")

    expect(orders).toContain('text-meta')
    expect(orders).toContain('FarmerDataTable')

    expect(needs).toContain('FarmerDataTable')
  })

  test('admin management views keep responsive grids and clean copy', () => {
    const moderasi = readDashboardFile('admin-moderasi-view.tsx')
    const pengguna = readDashboardFile('admin-pengguna-view.tsx')
    const verifikasi = readDashboardFile('admin-verifikasi-view.tsx')
    const docPreview = readAdminSubFile('verification-document-preview.tsx')

    expect(moderasi).toContain('DashboardPageHeader')
    expect(moderasi).toContain("responsiveLayout='scroll'")
    expect(moderasi).toContain('AlertDialog')
    expect(moderasi).toContain('min-h-11')
    expect(moderasi).not.toContain('Lihat publik')

    expect(pengguna).toContain('flex-wrap')
    expect(pengguna).toContain('text-meta')
    expect(pengguna).not.toContain('RBAC')

    expect(verifikasi).toContain('DashboardPageHeader')
    expect(verifikasi).toContain('VerificationDocumentPreview')
    expect(verifikasi).toContain("responsiveLayout='scroll'")
    expect(docPreview).toContain('grid-cols-1 gap-3')
  })

  test('farmer dashboard uses shadcn primitives and displays relational names instead of raw IDs', () => {
    const farmerDirs = [DASHBOARD_DIR, FARMER_SUBDIR]
    const farmerFiles = farmerDirs.flatMap((dir) =>
      readdirSync(dir)
        .filter(
          (name) => name.endsWith('.tsx') && (dir === FARMER_SUBDIR || name.startsWith('farmer'))
        )
        .map((name) => ({ name, content: readFileSync(join(dir, name), 'utf8') }))
    )

    for (const file of farmerFiles) {
      expect(file.content).not.toMatch(/\bspace-[xy]-\d/)
      expect(file.content).not.toMatch(/\bamber-|\bdark:/)
      expect(file.content).not.toContain('>{order.id}<')
      expect(file.content).not.toContain('>{complaint.orderId}<')
      expect(file.content).not.toContain('>{item.orderId}<')
    }

    const dataTable = readFarmerSubFile('farmer-data-table.tsx')
    const analytics = readFarmerSubFile('distribution-analytics.tsx')
    const payouts = readFarmerSubFile('payout-history.tsx')

    expect(dataTable).toContain('<SelectGroup>')
    expect(analytics).toContain('<Progress')
    expect(payouts).toContain('buyerName')
  })

  test('admin dashboard uses shadcn primitives, responsive touch targets, and displays relational names instead of raw IDs', () => {
    const adminDirs = [DASHBOARD_DIR, ADMIN_SUBDIR]
    const adminFiles = adminDirs.flatMap((dir) =>
      readdirSync(dir)
        .filter(
          (name) => name.endsWith('.tsx') && (dir === ADMIN_SUBDIR || name.startsWith('admin'))
        )
        .map((name) => ({ name, content: readFileSync(join(dir, name), 'utf8') }))
    )

    for (const file of adminFiles) {
      expect(file.content).not.toMatch(/\bspace-[xy]-\d/)
      expect(file.content).not.toMatch(/\btext-xs\b/)
      expect(file.content).not.toContain('>{item.farmerId}<')
      expect(file.content).not.toContain('>{item.userId}<')
      expect(file.content).not.toContain('>{item.targetId}<')
    }

    const priorityQueue = readAdminSubFile('priority-queue.tsx')
    const kpiCards = readAdminSubFile('operational-kpi-cards.tsx')
    const verifikasi = readDashboardFile('admin-verifikasi-view.tsx')
    const orderTable = readAdminSubFile('order-monitoring-table.tsx')
    const pesananView = readDashboardFile('admin-pesanan-view.tsx')
    const timeline = readAdminSubFile('transaction-timeline.tsx')
    const pengaduanView = readDashboardFile('admin-pengaduan-view.tsx')
    const complaintTimeline = readAdminSubFile('complaint-timeline.tsx')
    const refundManagement = readAdminSubFile('refund-management.tsx')
    const carbonCoverage = readAdminSubFile('carbon-coverage.tsx')
    const distributionCharts = readAdminSubFile('distribution-charts.tsx')
    const exportPreview = readAdminSubFile('export-preview.tsx')
    const penggunaView = readDashboardFile('admin-pengguna-view.tsx')
    const roleDialog = readAdminSubFile('role-adjustment-dialog.tsx')
    const payoutCard = readAdminSubFile('payout-feature-card.tsx')
    const auditView = readDashboardFile('admin-audit-log-view.tsx')
    const auditDialog = readAdminSubFile('audit-log-detail-dialog.tsx')

    expect(priorityQueue).toContain('<Card')
    expect(kpiCards).toContain('Pangan Tersalurkan')
    expect(verifikasi).toContain('farmer.organization || farmer.name')
    expect(orderTable).toContain("responsiveLayout='scroll'")
    expect(orderTable).toContain('item.buyerName')
    expect(orderTable).toContain('item.farmerName')
    expect(pesananView).toContain('DashboardPageHeader')
    expect(timeline).toContain('active.commodityName')
    expect(timeline).toContain('active.buyerName')
    expect(timeline).toContain('active.farmerName')
    expect(pengaduanView).toContain("responsiveLayout='scroll'")
    expect(pengaduanView).toContain('item.commodityName')
    expect(pengaduanView).toContain('item.buyerName')
    expect(pengaduanView).toContain('item.farmerName')
    expect(complaintTimeline).toContain('active.commodityName')
    expect(complaintTimeline).toContain('active.buyerName')
    expect(refundManagement).toContain("responsiveLayout='scroll'")
    expect(refundManagement).toContain('ref.commodityName')
    expect(refundManagement).toContain('ref.buyerName')
    expect(carbonCoverage).toContain('coverage.methodologyVersion')
    expect(carbonCoverage).toContain('coverage.eligibleWeightKg')
    expect(distributionCharts).toContain('cat.category')
    expect(distributionCharts).toContain('area.areaName')
    expect(exportPreview).toContain("responsiveLayout='scroll'")
    expect(exportPreview).toContain('Kebijakan Redaksi Keamanan')
    expect(penggunaView).toContain("responsiveLayout='scroll'")
    expect(penggunaView).toContain('user.name')
    expect(penggunaView).toContain('user.email')
    expect(roleDialog).toContain('user.name')
    expect(roleDialog).toContain('Alasan Perubahan Akses')
    expect(payoutCard).toContain('Payout Petani')
    expect(auditView).toContain("responsiveLayout='scroll'")
    expect(auditView).toContain('log.actorName')
    expect(auditView).toContain('log.actorEmail')
    expect(auditDialog).toContain('item.actorName')
    expect(auditDialog).toContain('State Sebelum (Before)')
    expect(auditDialog).toContain('State Sesudah (After)')
  })
})
