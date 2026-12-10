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
const locationSchema = z.object({
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  address: z.string().trim().min(1).max(500),
  coordinates: z.object({
    type: z.literal('Point').default('Point'),
    coordinates: z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-90).max(90)
    ])
  }).strict()
}).strict();

const documentSchema = z.object({
  type: z.string().trim().min(1).max(100),
  url: z.string().trim().url()
}).strict();

const portfolioItemSchema = z.object({
  url: z.string().trim().url(),
  type: z.string().trim().min(1).max(60)
}).strict();

const availabilitySchema = z.object({
  date: z.coerce.date(),
  status: z.enum(['booked', 'blocked'])
}).strict();

export const vendorIdParamsSchema = z.object({ id: objectIdSchema });
export const vendorPackageParamsSchema = z.object({
  id: objectIdSchema,
  packageId: objectIdSchema
});

export const vendorCreateSchema = z.object({
  businessName: z.string().trim().min(1).max(150),
  logoUrl: z.string().trim().url().optional(),
  coverImageUrl: z.string().trim().url().optional(),
  about: z.string().trim().max(3000).optional(),
  professions: z.array(professionSchema).min(1).max(7),
  location: locationSchema,
  experienceYears: z.number().int().min(0).max(100).optional(),
  documents: z.array(documentSchema).max(30).optional(),
  portfolio: z.array(portfolioItemSchema).max(100).optional(),
  availability: z.array(availabilitySchema).max(500).optional()
}).strict();

export const vendorPatchSchema = z.object({
  businessName: z.string().trim().min(1).max(150).optional(),
  logoUrl: z.string().trim().url().nullable().optional(),
  coverImageUrl: z.string().trim().url().nullable().optional(),
  about: z.string().trim().max(3000).nullable().optional(),
  professions: z.array(professionSchema).min(1).max(7).optional(),
  location: locationSchema.optional(),
  experienceYears: z.number().int().min(0).max(100).optional(),
  documents: z.array(documentSchema).max(30).optional(),
  portfolio: z.array(portfolioItemSchema).max(100).optional(),
  availability: z.array(availabilitySchema).max(500).optional(),
  submitForVerification: z.boolean().optional(),
  goLive: z.boolean().optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required'
);

export const packageCreateSchema = z.object({
  serviceId: objectIdSchema,
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(3000).optional(),
  price: z.number().finite().min(0),
  duration: z.string().trim().min(1).max(100),
  deliverables: z.array(z.string().trim().min(1).max(300)).max(50).optional()
}).strict();

export const packagePatchSchema = z.object({
  serviceId: objectIdSchema.optional(),
  title: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  price: z.number().finite().min(0).optional(),
  duration: z.string().trim().min(1).max(100).optional(),
  deliverables: z.array(z.string().trim().min(1).max(300)).max(50).optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  'At least one package field is required'
);
