import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  createEventPlan,
  deleteEventPlan,
  getCustomerProfile,
  listFavorites,
  toggleFavorite,
  updateCustomerProfile
} from './users.controller.js';
import {
  customerProfilePatchSchema,
  eventPlanCreateSchema,
  eventPlanParamsSchema,
  favoriteVendorParamsSchema
} from './users.validation.js';

const router = Router();

router.use(verifyJWT, authorizeRoles('CUSTOMER'));
router.get('/profile', getCustomerProfile);
router.patch('/profile', validate(customerProfilePatchSchema), updateCustomerProfile);
router.post('/event-plans', validate(eventPlanCreateSchema), createEventPlan);
router.delete(
  '/event-plans/:planId',
  validate(eventPlanParamsSchema, 'params'),
  deleteEventPlan
);
router.get('/favorites', listFavorites);
router.post(
  '/favorites/:vendorId',
  validate(favoriteVendorParamsSchema, 'params'),
  toggleFavorite
);

export default router;
