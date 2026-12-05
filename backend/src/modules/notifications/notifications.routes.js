import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead
} from './notifications.controller.js';
import {
  notificationIdParamsSchema,
  notificationsQuerySchema
} from './notifications.validation.js';

const router = Router();
router.use(verifyJWT);

router.get('/', validate(notificationsQuerySchema, 'query'), listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch(
  '/:id/read',
  validate(notificationIdParamsSchema, 'params'),
  markNotificationRead
);

export default router;
