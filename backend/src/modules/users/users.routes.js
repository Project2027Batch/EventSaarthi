import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { listFavorites, toggleFavorite } from './users.controller.js';
import { favoriteVendorParamsSchema } from './users.validation.js';

const router = Router();

router.use(verifyJWT, authorizeRoles('CUSTOMER'));
router.get('/favorites', listFavorites);
router.post(
  '/favorites/:vendorId',
  validate(favoriteVendorParamsSchema, 'params'),
  toggleFavorite
);

export default router;
