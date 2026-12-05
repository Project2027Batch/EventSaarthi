import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { listPendingVendors, verifyVendor } from './admin.controller.js';
import { vendorIdParamsSchema, verifyVendorSchema } from './admin.validation.js';

const router = Router();
router.use(verifyJWT, authorizeRoles('ADMIN'));

router.get('/vendors/pending', listPendingVendors);
router.patch(
  '/vendors/:id/verify',
  validate(vendorIdParamsSchema, 'params'),
  validate(verifyVendorSchema),
  verifyVendor
);

export default router;
