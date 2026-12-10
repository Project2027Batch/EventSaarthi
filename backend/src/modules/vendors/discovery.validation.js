import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const professionSchema = z.enum([
  'Photographer',
  'Caterer',
  'Decorator',
  'Venue',
  'Makeup Artist',
  'Transportation',
  'DJ'
]);

const optionalNonnegativeNumber = z.preprocess(
  (value) => value === undefined || value === '' ? undefined : Number(value),
  z.number().finite().min(0).optional()
);

const booleanQuerySchema = (defaultValue) => z.preprocess((value) => {
  if (value === undefined) return defaultValue;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}, z.boolean());

export const vendorSearchQuerySchema = z.object({
  keyword: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  categoryId: objectIdSchema.optional(),
  serviceId: objectIdSchema.optional(),
  profession: professionSchema.optional(),
  minPrice: optionalNonnegativeNumber,
  maxPrice: optionalNonnegativeNumber,
  minRating: z.preprocess(
    (value) => value === undefined || value === '' ? undefined : Number(value),
    z.number().finite().min(0).max(5).optional()
  ),
  verifiedOnly: booleanQuerySchema(false),
  liveOnly: booleanQuerySchema(false),
  availableDate: z.coerce.date().optional(),
  sortBy: z.enum(['rating', 'price_asc', 'price_desc', 'experience']).default('rating'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict().refine(
  (query) => query.minPrice === undefined
    || query.maxPrice === undefined
    || query.minPrice <= query.maxPrice,
  { path: ['maxPrice'], message: 'maxPrice must be greater than or equal to minPrice' }
);

export const compareVendorsSchema = z.object({
  vendorIds: z.array(objectIdSchema).min(2).max(4)
    .refine(
      (vendorIds) => new Set(vendorIds.map((vendorId) => vendorId.toLowerCase())).size === vendorIds.length,
      'Vendor ids must be unique'
    )
}).strict();
