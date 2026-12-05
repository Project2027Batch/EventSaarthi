import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { listConversations, listMessages } from './messages.controller.js';
import {
  conversationIdParamsSchema,
  messageHistoryQuerySchema
} from './messages.validation.js';

const router = Router();
router.use(verifyJWT);

router.get('/conversations', listConversations);
router.get(
  '/:conversationId/messages',
  validate(conversationIdParamsSchema, 'params'),
  validate(messageHistoryQuerySchema, 'query'),
  listMessages
);

export default router;
