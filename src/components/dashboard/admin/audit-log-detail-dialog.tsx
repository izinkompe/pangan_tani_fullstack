'use client'

import { History, User } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { AdminAuditLogItem } from '@/types/api/admin'

interface AuditLogDetailDialogProps {
  item: AdminAuditLogItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AuditLogDetailDialog({ item, open, onOpenChange }: AuditLogDetailDialogProps) {
  if (!item) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-2xl'>
        <DialogHeader>
          <div className='flex items-center gap-2'>
            <History className='text-primary' />
            <DialogTitle>Detail Rekaman Log Audit</DialogTitle>
          </div>
          <DialogDescription>
            Rekaman aktivitas sistem dan jejak perubahan status entitas
          </DialogDescription>
        </DialogHeader>

        <div className='flex flex-col gap-4 py-2 text-sm'>
          <div className='grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-2'>
            <div className='flex flex-col gap-1'>
              <span className='text-muted-foreground'>Aktor Pelaksana</span>
              <div className='flex items-center gap-1.5 font-medium text-foreground'>
                <User className='size-4 text-muted-foreground' />
                <span>{item.actorName}</span>
              </div>
              <span className='text-meta text-muted-foreground'>{item.actorEmail}</span>
            </div>

            <div className='flex flex-col gap-1'>
              <span className='text-muted-foreground'>Aksi & Target</span>
              <div className='flex items-center gap-2'>
                <Badge variant='default'>{item.action}</Badge>
                <Badge variant='outline'>{item.targetType}</Badge>
              </div>
              <span className='font-mono text-meta text-muted-foreground'>
                ID Target: {item.targetId}
              </span>
            </div>

            <div className='flex flex-col gap-1 sm:col-span-2'>
              <span className='text-muted-foreground'>Waktu Kejadian</span>
              <span className='font-mono text-foreground'>
                {new Date(item.createdAt).toLocaleString('id-ID', {
                  dateStyle: 'full',
                  timeStyle: 'medium',
                })}
              </span>
            </div>
          </div>

          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <div className='flex flex-col gap-1.5'>
              <span className='font-medium text-foreground'>State Sebelum (Before)</span>
              <div className='h-48 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-meta'>
                {item.beforeState ? (
                  <pre className='whitespace-pre-wrap break-all'>
                    {JSON.stringify(item.beforeState, null, 2)}
                  </pre>
                ) : (
                  <span className='text-muted-foreground'>Tidak ada data state sebelum (null)</span>
                )}
              </div>
            </div>

            <div className='flex flex-col gap-1.5'>
              <span className='font-medium text-foreground'>State Sesudah (After)</span>
              <div className='h-48 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-meta'>
                {item.afterState ? (
                  <pre className='whitespace-pre-wrap break-all'>
                    {JSON.stringify(item.afterState, null, 2)}
                  </pre>
                ) : (
                  <span className='text-muted-foreground'>Tidak ada data state sesudah (null)</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant='outline'
            className='min-h-11 w-full sm:w-auto'
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
