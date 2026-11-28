import 'server-only'
import { and, desc, eq } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { complaintAttachments, complaintMessages, complaints, orders } from '@/lib/db/schema'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import type {
  ComplaintListQueryDTO,
  CreateComplaintBodyDTO,
  ReplyComplaintBodyDTO,
} from './complaints.dto'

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

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }))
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
      type: 'system_alert',
      title: 'Laporan pengaduan pesanan baru',
      message: 'Pembeli mengajukan laporan pengaduan terkait pesanan Anda.',
      href: '/dashboard/pesanan',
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
    .select({ id: complaints.id, buyerId: complaints.buyerId, farmerId: complaints.farmerId })
    .from(complaints)
    .where(and(eq(complaints.id, complaintId), ownerFilter))
    .limit(1)

  if (!complaint) {
    throw new ApiError(404, 'Pengaduan tidak ditemukan', 'NOT_FOUND')
  }

  const createdMsg = await db.transaction(async (tx) => {
    const [msg] = await tx
      .insert(complaintMessages)
      .values({
        complaintId,
        senderId: userId,
        message: body.message,
      })
      .returning({ id: complaintMessages.id, createdAt: complaintMessages.createdAt })

    if (body.attachments.length > 0) {
      await tx.insert(complaintAttachments).values(
        body.attachments.map((att) => ({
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
      type: 'system_alert',
      title: 'Balasan baru pada laporan pengaduan',
      message: 'Ada tanggapan baru terkait laporan pengaduan pesanan.',
      href: role === 'farmer' ? '/akun/pengaduan' : '/dashboard/pesanan',
    },
  ])

  return { id: createdMsg.id, createdAt: createdMsg.createdAt.toISOString() }
}
