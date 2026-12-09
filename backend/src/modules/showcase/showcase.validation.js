import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid showcase image id');

export const showcaseIdParamsSchema = z.object({
  id: objectIdSchema
});

export const createShowcaseSchema = z.object({
  imageUrl: z.string().trim().url(),
  caption: z.string().trim().max(120).optional()
}).strict();

export const updateShowcaseSchema = z.object({
  imageUrl: z.string().trim().url().optional(),
  caption: z.string().trim().max(120).optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required'
);

export const reorderShowcaseSchema = z.object({
  orderedIds: z.array(objectIdSchema).min(1).max(12)
}).strict();
