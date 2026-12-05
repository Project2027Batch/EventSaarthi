import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const favoriteVendorParamsSchema = z.object({
  vendorId: objectIdSchema
});

export const eventPlanParamsSchema = z.object({
  planId: objectIdSchema
});

export const customerProfilePatchSchema = z.object({
  preferredCities: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
  preferredEventTypes: z.array(z.string().trim().min(1).max(100)).max(20).optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  'At least one customer profile field is required'
);

export const eventPlanCreateSchema = z.object({
  title: z.string().trim().min(1).max(150),
  eventType: z.string().trim().min(1).max(100),
  eventDate: z.coerce.date(),
  city: z.string().trim().min(1).max(100),
  guestCount: z.number().int().min(1).max(100000).optional(),
  budget: z.number().finite().min(0).optional(),
  notes: z.string().trim().max(1000).optional()
}).strict();
