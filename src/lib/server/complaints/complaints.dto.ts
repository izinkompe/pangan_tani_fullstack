import { z } from 'zod'
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_UPLOAD_BYTES } from '@/lib/validation/file-upload'

export const ComplaintIdParamsSchema = z.object({
  id: z.uuid(),
})

export const ComplaintListQuerySchema = z.object({
  orderId: z.uuid().optional(),
})

const AttachmentObjectInputSchema = z.object({
  objectKey: z.string().trim().min(1).max(300),
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  sizeBytes: z.int().positive().max(MAX_IMAGE_UPLOAD_BYTES),
})

const AttachmentInputSchema = z.union([
  AttachmentObjectInputSchema,
  z.string().trim().min(1).max(500),
])

export const CreateComplaintBodySchema = z.object({
  orderId: z.uuid(),
  type: z.enum([
    'weight_discrepancy',
    'quality_issue',
    'pickup_failure',
    'cancellation_request',
    'other',
  ]),
  description: z.string().trim().min(10).max(2000),
  attachments: z.array(AttachmentObjectInputSchema).max(3).default([]),
})

export const ReplyComplaintBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  attachments: z.array(AttachmentInputSchema).max(3).default([]),
})

export type ComplaintListQueryDTO = z.output<typeof ComplaintListQuerySchema>
export type CreateComplaintBodyDTO = z.output<typeof CreateComplaintBodySchema>
export type ReplyComplaintBodyDTO = z.output<typeof ReplyComplaintBodySchema>
