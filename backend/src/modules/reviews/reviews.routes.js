import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { createReview, listVendorReviews } from './reviews.controller.js';
import {
  reviewCreateSchema,
  vendorReviewsParamsSchema,
  vendorReviewsQuerySchema
} from './reviews.validation.js';

const router = Router();

router.post(
  '/',
  verifyJWT,
  authorizeRoles('CUSTOMER'),
  validate(reviewCreateSchema),
  createReview
);
router.get(
  '/vendor/:vendorId',
  validate(vendorReviewsParamsSchema, 'params'),
  validate(vendorReviewsQuerySchema, 'query'),
  listVendorReviews
);

export default router;
