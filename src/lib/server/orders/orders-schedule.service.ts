import 'server-only'
import { and, eq, inArray } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { notifications, orders } from '@/lib/db/schema'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { invalidateOrderCaches } from './orders-cache'
import type {
  FarmerProposeScheduleBodyDTO,
  OwnerOrderDTO,
  RespondScheduleProposalBodyDTO,
} from './orders.dto'
import { getOrderForSession } from './orders.service'

export async function proposeOrderSchedule(
  session: ServerSession,
  orderId: string,
  body: FarmerProposeScheduleBodyDTO
): Promise<OwnerOrderDTO> {
  const db = getDb()
  const proposedSlot = {
    id: body.slotId ?? crypto.randomUUID(),
    date: body.date,
    startTime: body.startTime,
    endTime: body.endTime,
  }

  const [updated] = await db
    .update(orders)
    .set({
      proposedScheduleSlot: proposedSlot,
      scheduleProposalStatus: 'pending',
      scheduleProposalNote: body.reason,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.farmerId, session.userId),
        inArray(orders.status, ['processing', 'ready_for_pickup'])
      )
    )
    .returning({ id: orders.id, offerId: orders.offerId, buyerId: orders.buyerId })

  if (!updated) {
    throw new ApiError(
      409,
      'Pesanan tidak ditemukan atau tidak dalam status yang dapat dijadwalkan ulang',
      'INVALID_ORDER_STATE'
    )
  }

  await db
    .insert(notifications)
    .values({
      userId: updated.buyerId,
      eventKey: `order:schedule-proposed:${updated.id}:${proposedSlot.id}`,
      type: 'schedule_proposal',
      title: 'Usulan perubahan jadwal pengambilan',
      message: `Petani mengusulkan jadwal baru pada ${body.date} (${body.startTime}–${body.endTime}).`,
      href: `/pesanan/${updated.id}`,
    })
    .onConflictDoNothing()

  await invalidateOrderCaches(updated.offerId, [updated.buyerId])
  return getOrderForSession(session, orderId)
}

export async function respondToScheduleProposal(
  session: ServerSession,
  orderId: string,
  body: RespondScheduleProposalBodyDTO
): Promise<OwnerOrderDTO> {
  const existing = await getOrderForSession(session, orderId)
  if (existing.buyerId !== session.userId) {
    throw new ApiError(403, 'Hanya pembeli pemilik pesanan yang dapat merespons', 'FORBIDDEN')
  }
  if (existing.scheduleProposalStatus !== 'pending' || !existing.proposedScheduleSlot) {
    throw new ApiError(409, 'Tidak ada usulan jadwal yang menunggu respons', 'INVALID_ORDER_STATE')
  }

  const db = getDb()
  const isAccepted = body.action === 'accept'
  await db
    .update(orders)
    .set({
      scheduleSlotSnapshot: isAccepted ? existing.proposedScheduleSlot : existing.scheduleSlot,
      proposedScheduleSlot: null,
      scheduleProposalStatus: isAccepted ? 'accepted' : 'rejected',
      scheduleProposalNote: body.reason ?? existing.scheduleProposalNote ?? null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.buyerId, session.userId),
        eq(orders.scheduleProposalStatus, 'pending')
      )
    )

  await db
    .insert(notifications)
    .values({
      userId: existing.farmerId,
      eventKey: `order:schedule-response:${orderId}:${isAccepted}:${Date.now()}`,
      type: 'schedule_response',
      title: isAccepted ? 'Perubahan jadwal disetujui' : 'Perubahan jadwal ditolak',
      message: isAccepted
        ? `Pembeli menyetujui jadwal pengambilan baru (${existing.proposedScheduleSlot.date} ${existing.proposedScheduleSlot.startTime}–${existing.proposedScheduleSlot.endTime}).`
        : 'Pembeli menolak usulan jadwal baru. Mohon koordinasikan kembali melalui detail pesanan.',
      href: '/dashboard/pesanan',
    })
    .onConflictDoNothing()

  await invalidateOrderCaches(existing.offerId, [existing.farmerId])
  return getOrderForSession(session, orderId)
}
