import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  createEnquiry,
  getEnquiry,
  listEnquiries
} from './enquiries.controller.js';
import { enquiryCreateSchema, enquiryIdParamsSchema } from './enquiries.validation.js';

const router = Router();

router.use(verifyJWT);
router.get('/', authorizeRoles('CUSTOMER', 'VENDOR'), listEnquiries);
router.post(
  '/',
  authorizeRoles('CUSTOMER'),
  validate(enquiryCreateSchema),
  createEnquiry
);
router.get(
  '/:id',
  authorizeRoles('CUSTOMER', 'VENDOR'),
  validate(enquiryIdParamsSchema, 'params'),
  getEnquiry
);

export default router;
