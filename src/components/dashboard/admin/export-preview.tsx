'use client'

import { useState } from 'react'
import { Download, FileSpreadsheet, ShieldAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { useAdminStatsExportPreview } from '@/hooks/api/use-admin'

interface ExportPreviewProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  filters: {
    dateFrom?: string
    dateTo?: string
    category?: string
    area?: string
  }
}

export function ExportPreview({ open, onOpenChange, filters }: ExportPreviewProps) {
  const { data: preview, isLoading, isError } = useAdminStatsExportPreview(filters, open)
  const [downloading, setDownloading] = useState(false)

  function handleDownloadCsv() {
    setDownloading(true)
    const searchParams = new URLSearchParams()
    searchParams.set('format', 'csv')
    if (filters.dateFrom) searchParams.set('dateFrom', filters.dateFrom)
    if (filters.dateTo) searchParams.set('dateTo', filters.dateTo)
    if (filters.category && filters.category !== 'all') {
      searchParams.set('category', filters.category)
    }
    if (filters.area && filters.area !== 'all') {
      searchParams.set('area', filters.area)
    }

    const downloadUrl = `/api/admin/stats/export?${searchParams.toString()}`

    const link = document.createElement('a')
    link.href = downloadUrl
    link.setAttribute('download', '')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success('Ekspor Dimulai', 'Berkas CSV ter-redaksi sedang diunduh.')
    setDownloading(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-3xl'>
        <DialogHeader>
          <div className='flex items-center gap-2'>
            <FileSpreadsheet className='text-primary' />
            <DialogTitle>Pratinjau Ekspor Data Distribusi</DialogTitle>
          </div>
          <DialogDescription>
            Tinjau sampel baris dan struktur kolom sebelum mengunduh berkas laporan CSV resmi.
          </DialogDescription>
        </DialogHeader>

        <div className='flex flex-col gap-4 py-2'>
          <Alert>
            <ShieldAlert />
            <AlertDescription className='text-meta'>
              Kebijakan Redaksi Keamanan: Seluruh data pribadi sensitif (NIK, nomor rekening bank,
              dan koordinat rumah privat) secara otomatis ter-redaksi dari hasil ekspor. Aktivitas
              ekspor ini dicatat di log audit sistem.
            </AlertDescription>
          </Alert>

          {isLoading ? (
            <Skeleton className='h-48 w-full' />
          ) : isError ? (
            <Alert variant='destructive'>
              <AlertDescription>Gagal memuat pratinjau data ekspor.</AlertDescription>
            </Alert>
          ) : preview ? (
            <div className='flex flex-col gap-3'>
              <div className='flex flex-wrap items-center justify-between gap-2 text-sm'>
                <span className='font-medium text-foreground'>
                  Total {preview.rowCount.toLocaleString('id-ID')} baris data terfilter
                </span>
                <Badge variant='outline'>{preview.columnCount} Kolom Terstandarisasi</Badge>
              </div>

              <div className='rounded-lg border border-border'>
                <Table responsiveLayout='scroll' aria-label='Pratinjau baris ekspor'>
                  <TableHeader>
                    <TableRow>
                      {preview.columns.map((col) => (
                        <TableHead key={col}>{col}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.sampleRows.map((row, rowIdx) => (
                      <TableRow key={`row-${rowIdx}`}>
                        {row.map((cell, cellIdx) => (
                          <TableCell
                            key={`cell-${cellIdx}`}
                            className='font-mono text-meta tabular-nums'
                          >
                            {cell}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className='sm:flex-row sm:justify-between'>
          <Button variant='outline' className='min-h-11' onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          <Button
            className='min-h-11'
            disabled={isLoading || !preview || preview.rowCount === 0 || downloading}
            onClick={handleDownloadCsv}
          >
            <Download data-icon='inline-start' />
            Unduh Berkas CSV ({preview?.rowCount ?? 0} Baris)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
