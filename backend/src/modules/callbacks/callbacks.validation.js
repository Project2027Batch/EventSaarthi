import { z } from 'zod';

export const createCallbackSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
  email: z.string().trim().email('Valid email is required').max(150).optional(),
  eventType: z.string().trim().min(1).max(80).optional(),
  city: z.string().trim().max(100).optional(),
  preferredTime: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1000).optional()
}).strict();
