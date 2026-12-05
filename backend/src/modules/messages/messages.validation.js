import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const conversationIdParamsSchema = z.object({
  conversationId: objectIdSchema
});

export const joinConversationSchema = z.object({
  conversationId: objectIdSchema
}).strict();

export const messageHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50)
}).strict();

export const sendMessageSchema = z.object({
  conversationId: objectIdSchema,
  text: z.string().trim().max(5000).optional(),
  attachmentUrl: z.string().trim().url().max(2048).optional(),
  quoteRef: objectIdSchema.optional()
}).strict().refine(
  (message) => Boolean(message.text || message.attachmentUrl),
  'Message text or attachmentUrl is required'
);

export const markReadSchema = z.object({
  conversationId: objectIdSchema,
  messageIds: z.array(objectIdSchema).max(100).optional()
}).strict();
