import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid workspace id');
const stringList = z.array(z.string().trim().min(1).max(200)).max(100);

const photographerFields = {
  equipment: stringList.optional(),
  deliverablesList: stringList.optional(),
  shootCalendar: z.array(z.object({
    date: z.coerce.date(),
    clientName: z.string().trim().min(1).max(150),
    notes: z.string().trim().max(1000).optional()
  }).strict()).max(500).optional()
};

const catererFields = {
  perPlatePricing: z.object({
    min: z.number().finite().min(0),
    max: z.number().finite().min(0)
  }).strict().refine((value) => value.min <= value.max, 'Minimum price cannot exceed maximum price').optional(),
  menuItems: z.array(z.object({
    name: z.string().trim().min(1).max(150),
    category: z.string().trim().min(1).max(100),
    isVeg: z.boolean()
  }).strict()).max(500).optional(),
  staffCount: z.number().int().min(0).max(10000).optional()
};

const venueFields = {
  halls: z.array(z.object({
    name: z.string().trim().min(1).max(150),
    capacity: z.number().int().min(1).max(100000),
    pricePerDay: z.number().finite().min(0)
  }).strict()).max(100).optional(),
  facilities: stringList.optional()
};

const decoratorFields = {
  themes: z.array(z.object({
    name: z.string().trim().min(1).max(150),
    basePrice: z.number().finite().min(0),
    images: z.array(z.string().trim().url()).max(50).optional()
  }).strict()).max(100).optional(),
  materialsInventory: stringList.optional()
};

const makeupArtistFields = {
  specialties: stringList.optional(),
  kitBrands: stringList.optional(),
  sessionRate: z.number().finite().min(0).optional(),
  trialAvailable: z.boolean().optional()
};

const transportationFields = {
  fleet: z.array(z.object({
    vehicleType: z.string().trim().min(1).max(100),
    model: z.string().trim().min(1).max(150),
    capacity: z.number().int().min(1).max(200),
    pricePerDay: z.number().finite().min(0)
  }).strict()).max(100).optional(),
  serviceAreas: stringList.optional()
};

const djFields = {
  genres: stringList.optional(),
  soundEquipment: stringList.optional(),
  lightingIncluded: z.boolean().optional(),
  basePackageHours: z.number().int().min(1).max(72).optional()
};

export const workspaceIdParamsSchema = z.object({ id: objectIdSchema });

export const workspaceCreateSchema = z.discriminatedUnion('professionType', [
  z.object({
    professionType: z.literal('Photographer'),
    ...photographerFields
  }).strict(),
  z.object({
    professionType: z.literal('Caterer'),
    perPlatePricing: z.object({
      min: z.number().finite().min(0),
      max: z.number().finite().min(0)
    }).strict().refine((value) => value.min <= value.max, 'Minimum price cannot exceed maximum price'),
    menuItems: z.array(z.object({
      name: z.string().trim().min(1).max(150),
      category: z.string().trim().min(1).max(100),
      isVeg: z.boolean()
    }).strict()).max(500).optional(),
    staffCount: z.number().int().min(0).max(10000)
  }).strict(),
  z.object({
    professionType: z.literal('Venue'),
    ...venueFields
  }).strict(),
  z.object({
    professionType: z.literal('Decorator'),
    ...decoratorFields
  }).strict(),
  z.object({
    professionType: z.literal('Makeup Artist'),
    ...makeupArtistFields
  }).strict(),
  z.object({
    professionType: z.literal('Transportation'),
    ...transportationFields
  }).strict(),
  z.object({
    professionType: z.literal('DJ'),
    ...djFields
  }).strict()
]);

function patchSchema(fields) {
  return z.object({
    ...fields
  }).strict().refine(
    (value) => Object.keys(value).length > 0,
    'At least one profession-specific field is required'
  );
}

export const workspacePatchSchemas = {
  Photographer: patchSchema(photographerFields),
  Caterer: patchSchema(catererFields),
  Venue: patchSchema(venueFields),
  Decorator: patchSchema(decoratorFields),
  'Makeup Artist': patchSchema(makeupArtistFields),
  Transportation: patchSchema(transportationFields),
  DJ: patchSchema(djFields)
};
