import 'server-only'
import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  complaintAttachments,
  complaintMessages,
  complaints,
  orders,
  userProfiles,
} from '@/lib/db/schema'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import { createSignedPrivateReadUrl, isR2Configured } from '@/lib/server/storage/r2'
import type {
  ComplaintListQueryDTO,
  CreateComplaintBodyDTO,
  ReplyComplaintBodyDTO,
} from './complaints.dto'

async function resolveAttachmentUrl(objectKey: string): Promise<string> {
  if (isR2Configured() && !objectKey.startsWith('http')) {
    return createSignedPrivateReadUrl(objectKey, 120)
  }
  return objectKey
}

async function hydrateComplaints(
  rows: Array<{
    id: string
    orderId: string
    buyerId: string
    farmerId: string
    type:
      'weight_discrepancy' | 'quality_issue' | 'pickup_failure' | 'cancellation_request' | 'other'
    status: 'open' | 'in_investigation' | 'resolved' | 'closed'
    description: string
    resolutionNote: string | null
    createdAt: Date
    updatedAt: Date
  }>
) {
  if (rows.length === 0) return []

  const db = getDb()
  const complaintIds = rows.map((row) => row.id)
  const reporterIds = Array.from(new Set(rows.map((row) => row.buyerId)))
  const orderIds = Array.from(new Set(rows.map((row) => row.orderId)))

  const [reporters, relatedOrders, messages, attachments] = await Promise.all([
    db
      .select({ userId: userProfiles.userId, name: userProfiles.name })
      .from(userProfiles)
      .where(inArray(userProfiles.userId, reporterIds)),
    db
      .select({
        id: orders.id,
        commodityName: orders.commodityNameSnapshot,
        quantityKg: orders.quantityKg,
      })
      .from(orders)
      .where(inArray(orders.id, orderIds)),
    db
      .select({
        id: complaintMessages.id,
        complaintId: complaintMessages.complaintId,
        senderId: complaintMessages.senderId,
        senderName: userProfiles.name,
        senderRole: userProfiles.role,
        message: complaintMessages.message,
        createdAt: complaintMessages.createdAt,
      })
      .from(complaintMessages)
      .innerJoin(userProfiles, eq(complaintMessages.senderId, userProfiles.userId))
      .where(inArray(complaintMessages.complaintId, complaintIds))
      .orderBy(asc(complaintMessages.createdAt)),
    db
      .select({
        complaintId: complaintAttachments.complaintId,
        messageId: complaintAttachments.messageId,
        objectKey: complaintAttachments.objectKey,
      })
      .from(complaintAttachments)
      .where(inArray(complaintAttachments.complaintId, complaintIds)),
  ])

  const reporterNameById = new Map(reporters.map((r) => [r.userId, r.name]))
  const orderById = new Map(relatedOrders.map((o) => [o.id, o]))
  const resolvedUrls = await Promise.all(
    attachments.map(async (att) => ({
      ...att,
      url: await resolveAttachmentUrl(att.objectKey),
    }))
  )

  const evidenceByComplaint = new Map<string, string[]>()
  const attachmentsByMessage = new Map<string, string[]>()
  for (const att of resolvedUrls) {
    if (att.messageId) {
      const list = attachmentsByMessage.get(att.messageId) ?? []
      list.push(att.url)
      attachmentsByMessage.set(att.messageId, list)
    } else {
      const list = evidenceByComplaint.get(att.complaintId) ?? []
      list.push(att.url)
      evidenceByComplaint.set(att.complaintId, list)
    }
  }

  const messagesByComplaint = new Map<
    string,
    Array<{
      id: string
      senderRole: 'admin' | 'buyer' | 'farmer'
      senderName: string
      message: string
      attachments?: string[]
      createdAt: string
    }>
  >()
  for (const msg of messages) {
    const list = messagesByComplaint.get(msg.complaintId) ?? []
    const msgAttachments = attachmentsByMessage.get(msg.id)
    list.push({
      id: msg.id,
      senderRole: msg.senderRole,
      senderName: msg.senderName,
      message: msg.message,
      attachments: msgAttachments && msgAttachments.length > 0 ? msgAttachments : undefined,
      createdAt: msg.createdAt.toISOString(),
    })
    messagesByComplaint.set(msg.complaintId, list)
  }

  return rows.map((row) => {
    const orderInfo = orderById.get(row.orderId)
    return {
      id: row.id,
      orderId: row.orderId,
      commodityName: orderInfo?.commodityName,
      orderQuantityKg: orderInfo?.quantityKg ? Number(orderInfo.quantityKg) : undefined,
      reporterId: row.buyerId,
      reporterName: reporterNameById.get(row.buyerId) ?? 'Pembeli',
      type: row.type,
      description: row.description,
      evidencePhotos: evidenceByComplaint.get(row.id),
      status: row.status,
      adminResolution: row.resolutionNote ?? undefined,
      clarificationMessages: messagesByComplaint.get(row.id),
      createdAt: row.createdAt.toISOString(),
      resolvedAt:
        row.status === 'resolved' || row.status === 'closed'
          ? row.updatedAt.toISOString()
          : undefined,
    }
  })
}

export async function listComplaintsForActor(
  userId: string,
  role: 'buyer' | 'farmer',
  query: ComplaintListQueryDTO
) {
  const db = getDb()
  const ownerFilter =
    role === 'farmer' ? eq(complaints.farmerId, userId) : eq(complaints.buyerId, userId)
  const conditions = [ownerFilter]
  if (query.orderId) {
    conditions.push(eq(complaints.orderId, query.orderId))
  }

  const rows = await db
    .select({
      id: complaints.id,
      orderId: complaints.orderId,
      buyerId: complaints.buyerId,
      farmerId: complaints.farmerId,
      type: complaints.type,
      status: complaints.status,
      description: complaints.description,
      resolutionNote: complaints.resolutionNote,
      createdAt: complaints.createdAt,
      updatedAt: complaints.updatedAt,
    })
    .from(complaints)
    .where(and(...conditions))
    .orderBy(desc(complaints.createdAt))

  return hydrateComplaints(rows)
}

export async function createBuyerComplaint(buyerId: string, body: CreateComplaintBodyDTO) {
  const db = getDb()
  const [order] = await db
    .select({ id: orders.id, farmerId: orders.farmerId })
    .from(orders)
    .where(and(eq(orders.id, body.orderId), eq(orders.buyerId, buyerId)))
    .limit(1)

  if (!order) {
    throw new ApiError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND')
  }

  const created = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(complaints)
      .values({
        orderId: order.id,
        buyerId,
        farmerId: order.farmerId,
        type: body.type,
        description: body.description,
      })
      .returning({ id: complaints.id, status: complaints.status })

    if (body.attachments.length > 0) {
      await tx.insert(complaintAttachments).values(
        body.attachments.map((att) => ({
          complaintId: inserted.id,
          objectKey: att.objectKey,
          mimeType: att.mimeType,
          sizeBytes: att.sizeBytes,
        }))
      )
    }

    return inserted
  })

  await emitNotifications([
    {
      userId: order.farmerId,
      eventKey: `complaint:created:farmer:${created.id}`,
      type: 'complaint_update',
      title: 'Laporan pengaduan pesanan baru',
      message: 'Pembeli mengajukan laporan pengaduan terkait pesanan Anda.',
      href: '/dashboard/pengaduan',
    },
  ])

  return created
}

export async function replyToComplaint(
  userId: string,
  role: 'buyer' | 'farmer',
  complaintId: string,
  body: ReplyComplaintBodyDTO
) {
  const db = getDb()
  const ownerFilter =
    role === 'farmer' ? eq(complaints.farmerId, userId) : eq(complaints.buyerId, userId)
  const [complaint] = await db
    .select({
      id: complaints.id,
      orderId: complaints.orderId,
      buyerId: complaints.buyerId,
      farmerId: complaints.farmerId,
      type: complaints.type,
      status: complaints.status,
      description: complaints.description,
      resolutionNote: complaints.resolutionNote,
      createdAt: complaints.createdAt,
      updatedAt: complaints.updatedAt,
    })
    .from(complaints)
    .where(and(eq(complaints.id, complaintId), ownerFilter))
    .limit(1)

  if (!complaint) {
    throw new ApiError(404, 'Pengaduan tidak ditemukan', 'NOT_FOUND')
  }

  const normalizedAttachments = body.attachments.map((att) =>
    typeof att === 'string'
      ? { objectKey: att, mimeType: 'image/jpeg' as const, sizeBytes: 1 }
      : att
  )

  const createdMsg = await db.transaction(async (tx) => {
    const [msg] = await tx
      .insert(complaintMessages)
      .values({
        complaintId,
        senderId: userId,
        message: body.message,
      })
      .returning({ id: complaintMessages.id, createdAt: complaintMessages.createdAt })

    if (normalizedAttachments.length > 0) {
      await tx.insert(complaintAttachments).values(
        normalizedAttachments.map((att) => ({
          complaintId,
          messageId: msg.id,
          objectKey: att.objectKey,
          mimeType: att.mimeType,
          sizeBytes: att.sizeBytes,
        }))
      )
    }

    return msg
  })

  const recipientId = role === 'farmer' ? complaint.buyerId : complaint.farmerId
  await emitNotifications([
    {
      userId: recipientId,
      eventKey: `complaint:reply:${createdMsg.id}`,
      type: 'complaint_update',
      title: 'Balasan baru pada laporan pengaduan',
      message: 'Ada tanggapan baru terkait laporan pengaduan pesanan.',
      href: role === 'farmer' ? '/akun/pengaduan' : '/dashboard/pengaduan',
    },
  ])

  const hydrated = await hydrateComplaints([complaint])
  return hydrated[0]
}
