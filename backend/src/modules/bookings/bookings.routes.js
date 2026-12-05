import { Router } from 'express';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  cancelBooking,
  getBooking,
  listBookings,
  updateBookingStatus
} from './bookings.controller.js';
import {
  bookingIdParamsSchema,
  bookingStatusSchema,
  cancellationSchema
} from './bookings.validation.js';

const router = Router();
router.use(verifyJWT, authorizeRoles('CUSTOMER', 'VENDOR', 'ADMIN'));

router.get('/', listBookings);
router.get('/:id', validate(bookingIdParamsSchema, 'params'), getBooking);
router.patch(
  '/:id/status',
  validate(bookingIdParamsSchema, 'params'),
  validate(bookingStatusSchema),
  updateBookingStatus
);
router.post(
  '/:id/cancel',
  authorizeRoles('CUSTOMER'),
  validate(bookingIdParamsSchema, 'params'),
  validate(cancellationSchema),
  cancelBooking
);

export default router;
