import type { Metadata } from 'next'
import { AdminAuditLogView } from '@/components/dashboard/admin-audit-log-view'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Log Audit Sistem',
  description:
    'Jejak audit integritas operasional, perubahan wewenang, dan kepatuhan sistem PanganTani.',
})

export default function AdminAuditLogPage() {
  return <AdminAuditLogView />
}
