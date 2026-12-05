import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  acceptQuote,
  createQuote,
  listQuotes,
  rejectQuote,
  updateQuote
} from './quotes.controller.js';
import {
  quoteCreateSchema,
  quoteIdParamsSchema,
  quoteListQuerySchema,
  quotePatchSchema
} from './quotes.validation.js';

const router = Router();

router.get(
  '/',
  verifyJWT,
  authorizeRoles('CUSTOMER', 'VENDOR'),
  validate(quoteListQuerySchema, 'query'),
  listQuotes
);
router.post(
  '/',
  verifyJWT,
  authorizeRoles('VENDOR'),
  validate(quoteCreateSchema),
  createQuote
);
router.patch(
  '/:id',
  verifyJWT,
  authorizeRoles('VENDOR', 'CUSTOMER'),
  validate(quoteIdParamsSchema, 'params'),
  validate(quotePatchSchema),
  updateQuote
);
router.post(
  '/:id/accept',
  verifyJWT,
  authorizeRoles('CUSTOMER'),
  validate(quoteIdParamsSchema, 'params'),
  acceptQuote
);
router.post(
  '/:id/reject',
  verifyJWT,
  authorizeRoles('CUSTOMER'),
  validate(quoteIdParamsSchema, 'params'),
  rejectQuote
);

export default router;
