import { z } from 'zod';

export const paymentCreateSchema = z.object({
  bookingId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid booking id')
}).strict();

export const paymentVerifySchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().regex(/^[a-f\d]{64}$/i, 'Invalid payment signature')
}).strict();
