import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  createWorkspace,
  listMyWorkspaces,
  updateWorkspace,
  validateWorkspacePatch
} from './workspaces.controller.js';
import {
  workspaceCreateSchema,
  workspaceIdParamsSchema
} from './workspaces.validation.js';

const router = Router();
router.use(verifyJWT, authorizeRoles('VENDOR'));

router.get('/my-workspaces', listMyWorkspaces);
router.post('/', validate(workspaceCreateSchema), createWorkspace);
router.patch(
  '/:id',
  validate(workspaceIdParamsSchema, 'params'),
  validateWorkspacePatch,
  updateWorkspace
);

export default router;
