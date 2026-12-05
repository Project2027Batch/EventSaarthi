import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const enquiryIdParamsSchema = z.object({ id: objectIdSchema });

export const enquiryCreateSchema = z.object({
  vendorId: objectIdSchema,
  eventType: z.string().trim().min(1).max(100),
  eventDate: z.coerce.date().refine((date) => date.getTime() > Date.now(), 'Event date must be in the future'),
  location: z.object({
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().min(1).max(100),
    address: z.string().trim().min(1).max(500)
  }).strict(),
  guestCount: z.number().int().min(1).max(100000),
  serviceRequirements: z.array(z.string().trim().min(1).max(500)).max(50).optional()
}).strict();
