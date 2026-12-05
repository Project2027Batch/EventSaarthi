import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  createPayment,
  paymentWebhook,
  verifyPayment
} from './payments.controller.js';
import {
  paymentCreateSchema,
  paymentVerifySchema
} from './payments.validation.js';

const router = Router();

router.post(
  '/create',
  verifyJWT,
  authorizeRoles('CUSTOMER'),
  validate(paymentCreateSchema),
  createPayment
);
router.post(
  '/verify',
  verifyJWT,
  authorizeRoles('CUSTOMER'),
  validate(paymentVerifySchema),
  verifyPayment
);
router.post('/webhook', paymentWebhook);

export default router;
