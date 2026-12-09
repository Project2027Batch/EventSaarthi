import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  deletePackageByAdmin,
  getAnalytics,
  listAllBookings,
  listAllEnquiries,
  listAllPackages,
  listAuditLogs,
  listCallbackRequests,
  listPendingVendors,
  listUsers,
  listVendors,
  updateCallbackRequest,
  updateUserAccess,
  verifyVendor
} from './admin.controller.js';
import {
  adminBookingsQuerySchema,
  adminCallbackUpdateSchema,
  adminPackagesQuerySchema,
  adminUserUpdateSchema,
  adminUsersQuerySchema,
  adminVendorsQuerySchema,
  callbackIdParamsSchema,
  packageIdParamsSchema,
  userIdParamsSchema,
  vendorIdParamsSchema,
  verifyVendorSchema
} from './admin.validation.js';

const router = Router();
router.use(verifyJWT, authorizeRoles('ADMIN'));

router.get('/analytics', getAnalytics);
router.get('/vendors', validate(adminVendorsQuerySchema, 'query'), listVendors);
router.get('/vendors/pending', listPendingVendors);
router.patch(
  '/vendors/:id/verify',
  validate(vendorIdParamsSchema, 'params'),
  validate(verifyVendorSchema),
  verifyVendor
);
router.get('/users', validate(adminUsersQuerySchema, 'query'), listUsers);
router.patch(
  '/users/:id',
  validate(userIdParamsSchema, 'params'),
  validate(adminUserUpdateSchema),
  updateUserAccess
);
router.get('/bookings', validate(adminBookingsQuerySchema, 'query'), listAllBookings);
router.get('/enquiries', listAllEnquiries);
router.get('/packages', validate(adminPackagesQuerySchema, 'query'), listAllPackages);
router.delete(
  '/packages/:id',
  validate(packageIdParamsSchema, 'params'),
  deletePackageByAdmin
);
router.get('/audit-logs', listAuditLogs);
router.get('/callbacks', listCallbackRequests);
router.patch(
  '/callbacks/:id',
  validate(callbackIdParamsSchema, 'params'),
  validate(adminCallbackUpdateSchema),
  updateCallbackRequest
);

export default router;
