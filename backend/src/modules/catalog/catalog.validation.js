import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const slugSchema = z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const idParamsSchema = z.object({ id: objectIdSchema });

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  description: z.string().trim().max(1000).optional(),
  iconUrl: z.string().trim().url().optional(),
  isActive: z.boolean().optional()
}).strict();

export const categoryPatchSchema = categoryCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required'
);

export const serviceCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  categoryId: objectIdSchema,
  eventTypes: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  isActive: z.boolean().optional()
}).strict();

export const servicePatchSchema = serviceCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required'
);
