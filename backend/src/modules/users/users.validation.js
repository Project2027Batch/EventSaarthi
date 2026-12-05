import { z } from 'zod';

export const favoriteVendorParamsSchema = z.object({
  vendorId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid vendor id')
});
