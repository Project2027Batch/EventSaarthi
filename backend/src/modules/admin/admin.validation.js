import { z } from 'zod';

export const vendorIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid vendor id')
});

export const verifyVendorSchema = z.object({
  verificationStatus: z.enum(['Verified', 'Rejected', 'Suspended']),
  reason: z.string().trim().max(1000).optional()
}).strict();
