import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const bookingStatuses = [
  'PAYMENT_PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLATION_REQUESTED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED'
];

export const bookingIdParamsSchema = z.object({ id: objectIdSchema });

export const bookingStatusSchema = z.object({
  status: z.enum(bookingStatuses),
  cancellationReason: z.string().trim().min(1).max(2000).optional()
}).strict();

export const cancellationSchema = z.object({
  reason: z.string().trim().min(1).max(2000)
}).strict();
