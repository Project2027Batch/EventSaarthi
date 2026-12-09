import { z } from 'zod';

const vendorCategorySchema = z.enum([
  'Photographer',
  'Caterer',
  'Decorator',
  'Venue',
  'Makeup Artist',
  'Transportation',
  'DJ'
]);

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  phone: z.string().trim().max(30).optional(),
  city: z.string().trim().max(100).optional(),
  password: z.string().min(8).max(128),
  role: z.enum(['CUSTOMER', 'VENDOR']).default('CUSTOMER'),
  vendorCategories: z.array(vendorCategorySchema).min(1).max(7).optional()
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
  vendorCategories: z.array(vendorCategorySchema).min(1).max(7).optional()
}).strict();

export const refreshSchema = z.object({
  refreshToken: z.string().min(1)
}).strict();

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  avatarUrl: z.string().trim().url().nullable().optional(),
  vendorCategories: z.array(vendorCategorySchema).min(1).max(7).optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  'At least one profile field is required'
);
