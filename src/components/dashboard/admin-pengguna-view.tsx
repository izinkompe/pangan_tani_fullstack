'use client'

import { useState } from 'react'
import { AlertCircle, Search, UserCog } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAdminUsers } from '@/hooks/api/use-admin'
import { getRoleLabel } from '@/lib/auth/rbac'
import type { AdminUserItem } from '@/types/api/admin'
import { PayoutFeatureCard } from './admin/payout-feature-card'
import { RoleAdjustmentDialog } from './admin/role-adjustment-dialog'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua Peran' },
  { value: 'admin', label: 'Admin Operasional' },
  { value: 'farmer', label: 'Petani' },
  { value: 'buyer', label: 'Pembeli' },
] as const

export function AdminPenggunaView() {
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const {
    data: users = [],
    isLoading,
    isError,
  } = useAdminUsers({
    role: roleFilter !== 'all' ? roleFilter : undefined,
    query: searchQuery.trim() || undefined,
  })

  function handleOpenAdjustRole(user: AdminUserItem) {
    setSelectedUser(user)
    setDialogOpen(true)
  }

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Pengguna & Hak Akses'
        subtitle='Pengelolaan direktori akun, kebijakan peran pengguna, dan audit wewenang'
      />

      <PayoutFeatureCard />

      <Card>
        <CardHeader>
          <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <CardTitle>Direktori Akun Platform</CardTitle>
              <CardDescription>
                {users.length} pengguna terdaftar sesuai kriteria filter
              </CardDescription>
            </div>

            <div className='flex flex-wrap items-center gap-3'>
              <div className='relative w-full sm:w-64'>
                <Search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  type='search'
                  placeholder='Cari nama atau email...'
                  className='min-h-11 pl-9'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <DashboardFilterSelect
                ariaLabel='Filter peran pengguna'
                value={roleFilter}
                onValueChange={setRoleFilter}
                options={ROLE_FILTER_OPTIONS}
                className='min-h-11 w-full sm:w-44'
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isError && (
            <Alert variant='destructive' className='mb-4'>
              <AlertCircle />
              <AlertDescription>Gagal memuat daftar pengguna platform.</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <Skeleton className='h-64 w-full' />
          ) : users.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Tidak ada akun ditemukan</EmptyTitle>
                <EmptyDescription>
                  Coba sesuaikan kata kunci pencarian atau filter peran yang dipilih.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className='rounded-lg border border-border'>
              <Table responsiveLayout='scroll' aria-label='Daftar pengguna dan hak akses'>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Pengguna & Kontak</TableHead>
                    <TableHead>Peran & Akses</TableHead>
                    <TableHead>Verifikasi Petani</TableHead>
                    <TableHead>Aktivitas Platform</TableHead>
                    <TableHead>Tanggal Registrasi</TableHead>
                    <TableHead className='text-right'>Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className='flex flex-col gap-0.5'>
                          <span className='font-medium text-foreground'>{user.name}</span>
                          <span className='text-meta text-muted-foreground'>
                            {user.email} · {user.phone}
                          </span>
                          {user.organization && (
                            <span className='text-meta text-muted-foreground'>
                              Instansi: {user.organization}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={
                            user.role === 'admin'
                              ? 'default'
                              : user.role === 'farmer'
                                ? 'secondary'
                                : 'outline'
                          }
                        >
                          {getRoleLabel(user.role)}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        {user.role === 'farmer' ? (
                          <Badge variant={user.isVerifiedFarmer ? 'default' : 'outline'}>
                            {user.isVerifiedFarmer ? 'Terverifikasi' : 'Belum Diverifikasi'}
                          </Badge>
                        ) : (
                          <span className='text-meta text-muted-foreground'>-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className='flex flex-col gap-0.5 text-meta'>
                          {user.role === 'farmer' ? (
                            <span className='font-mono tabular-nums text-foreground'>
                              {user.offerCount ?? 0} penawaran panen
                            </span>
                          ) : (
                            <span className='font-mono tabular-nums text-foreground'>
                              {user.orderCount ?? 0} pesanan selesai
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className='text-meta text-muted-foreground'>
                        {new Date(user.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </TableCell>

                      <TableCell className='text-right'>
                        <Button
                          variant='outline'
                          className='min-h-11'
                          onClick={() => handleOpenAdjustRole(user)}
                        >
                          <UserCog data-icon='inline-start' />
                          Ubah Peran
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <RoleAdjustmentDialog user={selectedUser} open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}
