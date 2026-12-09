import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const vendorIdParamsSchema = z.object({ id: objectIdSchema });
export const userIdParamsSchema = z.object({ id: objectIdSchema });
export const packageIdParamsSchema = z.object({ id: objectIdSchema });
export const callbackIdParamsSchema = z.object({ id: objectIdSchema });

export const adminCallbackUpdateSchema = z.object({
  status: z.enum(['PENDING', 'CONTACTED', 'COMPLETED', 'CLOSED']),
  adminNote: z.string().trim().max(1000).optional()
}).strict();

export const verifyVendorSchema = z.object({
  verificationStatus: z.enum(['Verified', 'Rejected', 'Suspended', 'Under Review']),
  reason: z.string().trim().max(1000).optional()
}).strict();

export const adminVendorsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  verificationStatus: z.enum([
    'Draft',
    'Pending',
    'Under Review',
    'Verified',
    'Rejected',
    'Suspended'
  ]).optional(),
  profession: z.enum([
    'Photographer',
    'Caterer',
    'Decorator',
    'Venue',
    'Makeup Artist',
    'Transportation',
    'DJ'
  ]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

export const adminUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(['CUSTOMER', 'VENDOR', 'ADMIN']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

export const adminUserUpdateSchema = z.object({
  role: z.enum(['CUSTOMER', 'VENDOR', 'ADMIN']).optional(),
  isVerified: z.boolean().optional(),
  isSuspended: z.boolean().optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  'At least one user field is required'
);

export const adminBookingsQuerySchema = z.object({
  status: z.enum([
    'PAYMENT_PENDING',
    'CONFIRMED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLATION_REQUESTED',
    'CANCELLED',
    'REFUND_PENDING',
    'REFUNDED'
  ]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

export const adminPackagesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();
