'use client'

import { useState } from 'react'
import { ShieldAlert, UserCog } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useUpdateUserRole } from '@/hooks/api/use-admin'
import type { AdminUserItem } from '@/types/api/admin'
import type { UserRole } from '@/types/api/auth'

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'buyer', label: 'Pembeli (Reguler)' },
  { value: 'farmer', label: 'Petani (Produsen)' },
  { value: 'admin', label: 'Admin (Operasional & Kontrol)' },
]

interface RoleAdjustmentDialogProps {
  user: AdminUserItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RoleAdjustmentDialog({ user, open, onOpenChange }: RoleAdjustmentDialogProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(user?.role ?? 'buyer')
  const [reason, setReason] = useState('')
  const updateRoleMutation = useUpdateUserRole()

  if (!user) return null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const targetUser = user
    if (!targetUser) return
    if (reason.trim().length < 10) {
      toast.error(
        'Alasan Tidak Memadai',
        'Mohon tuliskan alasan perubahan peran minimal 10 karakter.'
      )
      return
    }

    updateRoleMutation.mutate(
      {
        userId: targetUser.id,
        role: selectedRole,
        reason: reason.trim(),
      },
      {
        onSuccess: () => {
          toast.success(
            'Peran Berhasil Diperbarui',
            `Peran akun ${targetUser.name} telah diubah menjadi ${selectedRole}. Perubahan tercatat di log audit.`
          )
          setReason('')
          onOpenChange(false)
        },
        onError: (err) => {
          toast.error('Gagal Mengubah Peran', err.message || 'Terjadi kesalahan sistem.')
        },
      }
    )
  }

  const selectedRoleLabel =
    ROLE_OPTIONS.find((r) => r.value === selectedRole)?.label ?? selectedRole

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-md'>
        <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
          <DialogHeader>
            <div className='flex items-center gap-2'>
              <UserCog className='text-primary' />
              <DialogTitle>Penyesuaian Hak Akses & Peran</DialogTitle>
            </div>
            <DialogDescription>
              Ubah peran akun <span className='font-semibold text-foreground'>{user.name}</span> (
              {user.email}).
            </DialogDescription>
          </DialogHeader>

          <Alert>
            <ShieldAlert />
            <AlertDescription className='text-meta'>
              Perubahan peran secara langsung mengatur kewenangan RBAC pengguna dalam mengakses
              fitur transaksi, penawaran panen, dan modul administrasi.
            </AlertDescription>
          </Alert>

          <Field>
            <FieldLabel htmlFor='role-select'>Pilih Peran Baru</FieldLabel>
            <Select
              items={ROLE_OPTIONS}
              value={selectedRole}
              onValueChange={(val) => {
                if (val) setSelectedRole(val as UserRole)
              }}
            >
              <SelectTrigger id='role-select' className='min-h-11 w-full'>
                <SelectValue>{selectedRoleLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor='role-reason'>Alasan Perubahan Akses (Audit Trail)</FieldLabel>
            <Textarea
              id='role-reason'
              className='min-h-20'
              placeholder='Contoh: Penugasan tim operasional wilayah Jawa Barat...'
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
            <span className='text-meta text-muted-foreground'>
              Minimal 10 karakter. Dicatat pada basis data audit logs.
            </span>
          </Field>

          <DialogFooter className='sm:flex-row sm:justify-between'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11'
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type='submit'
              className='min-h-11'
              disabled={
                updateRoleMutation.isPending ||
                reason.trim().length < 10 ||
                selectedRole === user.role
              }
            >
              {updateRoleMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
