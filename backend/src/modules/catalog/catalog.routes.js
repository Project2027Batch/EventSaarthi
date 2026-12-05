import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  createCategory,
  createService,
  deleteCategory,
  deleteService,
  getCategory,
  getService,
  listCategories,
  listServices,
  updateCategory,
  updateService
} from './catalog.controller.js';
import {
  categoryCreateSchema,
  categoryPatchSchema,
  idParamsSchema,
  serviceCreateSchema,
  servicePatchSchema
} from './catalog.validation.js';

const categoriesRouter = Router();
categoriesRouter.get('/', listCategories);
categoriesRouter.get('/:id', validate(idParamsSchema, 'params'), getCategory);
categoriesRouter.post(
  '/',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(categoryCreateSchema),
  createCategory
);
categoriesRouter.patch(
  '/:id',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(idParamsSchema, 'params'),
  validate(categoryPatchSchema),
  updateCategory
);
categoriesRouter.delete(
  '/:id',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(idParamsSchema, 'params'),
  deleteCategory
);

const servicesRouter = Router();
servicesRouter.get('/', listServices);
servicesRouter.get('/:id', validate(idParamsSchema, 'params'), getService);
servicesRouter.post(
  '/',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(serviceCreateSchema),
  createService
);
servicesRouter.patch(
  '/:id',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(idParamsSchema, 'params'),
  validate(servicePatchSchema),
  updateService
);
servicesRouter.delete(
  '/:id',
  verifyJWT,
  authorizeRoles('ADMIN'),
  validate(idParamsSchema, 'params'),
  deleteService
);

export { categoriesRouter, servicesRouter };
