import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  createShowcaseImage,
  deleteShowcaseImage,
  listPublicShowcaseImages,
  reorderShowcaseImages,
  updateShowcaseImage
} from './showcase.controller.js';
import {
  createShowcaseSchema,
  reorderShowcaseSchema,
  showcaseIdParamsSchema,
  updateShowcaseSchema
} from './showcase.validation.js';

const router = Router();

router.get('/', listPublicShowcaseImages);

router.post(
  '/',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(createShowcaseSchema),
  createShowcaseImage
);

router.patch(
  '/reorder',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(reorderShowcaseSchema),
  reorderShowcaseImages
);

router.patch(
  '/:id',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(showcaseIdParamsSchema, 'params'),
  validate(updateShowcaseSchema),
  updateShowcaseImage
);

router.delete(
  '/:id',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(showcaseIdParamsSchema, 'params'),
  deleteShowcaseImage
);

export default router;
