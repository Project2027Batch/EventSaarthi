import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const quoteItemSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(1000).optional(),
  price: z.number().finite().positive()
}).strict();

export const quoteIdParamsSchema = z.object({ id: objectIdSchema });
export const quoteListQuerySchema = z.object({
  enquiryId: objectIdSchema.optional()
}).strict();

export const quoteCreateSchema = z.object({
  enquiryId: objectIdSchema,
  items: z.array(quoteItemSchema).min(1).max(100),
  deliverables: z.array(z.string().trim().min(1).max(300)).max(100).optional(),
  validUntil: z.coerce.date()
}).strict();

const vendorQuotePatchSchema = z.object({
  items: z.array(quoteItemSchema).min(1).max(100).optional(),
  deliverables: z.array(z.string().trim().min(1).max(300)).max(100).optional(),
  validUntil: z.coerce.date().optional()
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');

const customerNegotiationSchema = z.object({
  status: z.literal('NEGOTIATION'),
  message: z.string().trim().min(1).max(2000)
}).strict();

export const quotePatchSchema = z.union([
  vendorQuotePatchSchema,
  customerNegotiationSchema
]);
