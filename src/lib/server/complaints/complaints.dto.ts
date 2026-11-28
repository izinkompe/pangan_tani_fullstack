import { z } from 'zod'
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_UPLOAD_BYTES } from '@/lib/validation/file-upload'

export const ComplaintIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const ComplaintListQuerySchema = z.object({
  orderId: z.string().uuid().optional(),
})

const AttachmentInputSchema = z.object({
  objectKey: z.string().trim().min(1).max(300),
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_IMAGE_UPLOAD_BYTES),
})

export const CreateComplaintBodySchema = z.object({
  orderId: z.string().uuid(),
  type: z.enum([
    'weight_discrepancy',
    'quality_issue',
    'pickup_failure',
    'cancellation_request',
    'other',
  ]),
  description: z.string().trim().min(10).max(2000),
  attachments: z.array(AttachmentInputSchema).max(3).default([]),
})

export const ReplyComplaintBodySchema = z.object({
  message: z.string().trim().min(2).max(2000),
  attachments: z.array(AttachmentInputSchema).max(3).default([]),
})

export type ComplaintListQueryDTO = z.infer<typeof ComplaintListQuerySchema>
export type CreateComplaintBodyDTO = z.infer<typeof CreateComplaintBodySchema>
export type ReplyComplaintBodyDTO = z.infer<typeof ReplyComplaintBodySchema>
