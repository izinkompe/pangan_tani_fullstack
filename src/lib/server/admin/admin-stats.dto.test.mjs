import { describe, expect, test } from 'bun:test'
import { AdminExportStatsQuerySchema, AdminStatsQuerySchema } from './admin.dto'
import {
  AdminDetailedDistributionStatsSchema,
  AdminExportPreviewSchema,
  AreaDistributionItemSchema,
  CarbonCoverageSchema,
  CategoryDistributionItemSchema,
} from '@/types/api/admin'

describe('admin statistics and export DTOs', () => {
  test('AdminStatsQuerySchema accepts optional filter criteria', () => {
    const emptyQuery = AdminStatsQuerySchema.safeParse({})
    expect(emptyQuery.success).toBe(true)

    const filteredQuery = AdminStatsQuerySchema.safeParse({
      dateFrom: '2026-01-01T00:00:00.000Z',
      dateTo: '2026-12-31T23:59:59.999Z',
      category: 'Sayuran',
      area: 'Kabupaten Bandung',
    })
    expect(filteredQuery.success).toBe(true)
    if (filteredQuery.success) {
      expect(filteredQuery.data.category).toBe('Sayuran')
      expect(filteredQuery.data.area).toBe('Kabupaten Bandung')
    }
  })

  test('AdminExportStatsQuerySchema defaults format to preview', () => {
    const defaultFormat = AdminExportStatsQuerySchema.parse({})
    expect(defaultFormat.format).toBe('preview')

    const csvFormat = AdminExportStatsQuerySchema.parse({
      format: 'csv',
      category: 'Buah',
    })
    expect(csvFormat.format).toBe('csv')
    expect(csvFormat.category).toBe('Buah')

    const invalidFormat = AdminExportStatsQuerySchema.safeParse({
      format: 'pdf',
    })
    expect(invalidFormat.success).toBe(false)
  })

  test('CarbonCoverageSchema validates valid methodology distribution', () => {
    const validCoverage = CarbonCoverageSchema.safeParse({
      eligibleWeightKg: 850,
      ineligibleWeightKg: 150,
      coveragePercent: 85,
      methodologyVersion: 'v1.2-2026',
    })
    expect(validCoverage.success).toBe(true)

    const negativeWeight = CarbonCoverageSchema.safeParse({
      eligibleWeightKg: -10,
      ineligibleWeightKg: 0,
      coveragePercent: 0,
      methodologyVersion: 'v1.0',
    })
    expect(negativeWeight.success).toBe(false)
  })

  test('CategoryDistributionItemSchema and AreaDistributionItemSchema validate aggregated results', () => {
    const validCategory = CategoryDistributionItemSchema.safeParse({
      category: 'Sayuran',
      totalWeightKg: 500,
      carbonSavedKgCo2e: 425.5,
      transactionCount: 25,
    })
    expect(validCategory.success).toBe(true)

    const validArea = AreaDistributionItemSchema.safeParse({
      areaName: 'Lembang',
      totalWeightKg: 300,
      transactionCount: 15,
    })
    expect(validArea.success).toBe(true)
  })

  test('AdminDetailedDistributionStatsSchema validates full platform payload', () => {
    const validStats = AdminDetailedDistributionStatsSchema.safeParse({
      totalDistributedWeightKg: 1200,
      totalRescuedFoodKg: 800,
      totalCarbonSavedKgCo2e: 640.2,
      totalCompletedTransactions: 48,
      activeFarmersCount: 12,
      activeBuyersCount: 30,
      carbonCoverage: {
        totalWeightKg: 1200,
        eligibleWeightKg: 1200,
        ineligibleWeightKg: 0,
        coveragePercent: 100,
        methodologyVersion: 'v1.2-2026',
      },
      byCategory: [
        {
          category: 'Sayuran',
          totalWeightKg: 700,
          carbonSavedKgCo2e: 350,
          transactionCount: 28,
        },
      ],
      byArea: [
        {
          areaName: 'Bandung Barat',
          totalWeightKg: 700,
          transactionCount: 28,
        },
      ],
    })
    expect(validStats.success).toBe(true)
  })

  test('AdminExportPreviewSchema validates row and column constraints', () => {
    const validPreview = AdminExportPreviewSchema.safeParse({
      rowCount: 2,
      columnCount: 7,
      columns: [
        'Tanggal Selesai',
        'Komoditas',
        'Kategori',
        'Bobot (kg)',
        'Total Transaksi (Rp)',
        'Karbon Tercegah (kg CO2e)',
        'Wilayah Distribusi',
      ],
      sampleRows: [
        ['2026-11-28', 'Tomat Segar', 'Sayuran', '100', 'Rp 800.000', '50.00', 'Lembang'],
      ],
    })
    expect(validPreview.success).toBe(true)

    const emptyColumns = AdminExportPreviewSchema.safeParse({
      rowCount: 0,
      columnCount: 0,
      columns: [],
      sampleRows: [],
    })
    expect(emptyColumns.success).toBe(false)
  })
})
