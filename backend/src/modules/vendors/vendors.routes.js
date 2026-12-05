import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  compareVendors,
  createPackage,
  createVendor,
  deletePackage,
  getMyVendor,
  getMyVendorOverview,
  getVendor,
  listPackages,
  listVendors,
  updatePackage,
  updateVendor
} from './vendors.controller.js';
import {
  packageCreateSchema,
  packagePatchSchema,
  vendorCreateSchema,
  vendorIdParamsSchema,
  vendorPackageParamsSchema,
  vendorPatchSchema
} from './vendors.validation.js';
import {
  compareVendorsSchema,
  vendorSearchQuerySchema
} from './discovery.validation.js';

const router = Router();

router.get('/', validate(vendorSearchQuerySchema, 'query'), listVendors);
router.post('/compare', validate(compareVendorsSchema), compareVendors);
router.get('/me', verifyJWT, authorizeRoles('VENDOR'), getMyVendor);
router.get('/me/overview', verifyJWT, authorizeRoles('VENDOR'), getMyVendorOverview);
router.post(
  '/',
  verifyJWT,
  authorizeRoles('VENDOR'),
  validate(vendorCreateSchema),
  createVendor
);
router.patch(
  '/:id',
  verifyJWT,
  authorizeRoles('VENDOR'),
  validate(vendorIdParamsSchema, 'params'),
  validate(vendorPatchSchema),
  updateVendor
);
router.get('/:id', validate(vendorIdParamsSchema, 'params'), getVendor);
router.post(
  '/:id/packages',
  verifyJWT,
  authorizeRoles('VENDOR'),
  validate(vendorIdParamsSchema, 'params'),
  validate(packageCreateSchema),
  createPackage
);
router.patch(
  '/:id/packages/:packageId',
  verifyJWT,
  authorizeRoles('VENDOR'),
  validate(vendorPackageParamsSchema, 'params'),
  validate(packagePatchSchema),
  updatePackage
);
router.delete(
  '/:id/packages/:packageId',
  verifyJWT,
  authorizeRoles('VENDOR'),
  validate(vendorPackageParamsSchema, 'params'),
  deletePackage
);
router.get('/:id/packages', validate(vendorIdParamsSchema, 'params'), listPackages);

export default router;
