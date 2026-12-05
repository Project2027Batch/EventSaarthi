import { Booking } from './booking.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { Payment } from '../payments/payment.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const transitionsByRole = {
  CUSTOMER: {
    PAYMENT_PENDING: ['CANCELLED'],
    CONFIRMED: ['CANCELLATION_REQUESTED'],
    IN_PROGRESS: ['CANCELLATION_REQUESTED']
  },
  VENDOR: {
    CONFIRMED: ['IN_PROGRESS'],
    IN_PROGRESS: ['COMPLETED'],
    CANCELLATION_REQUESTED: ['CONFIRMED']
  },
  ADMIN: {
    PAYMENT_PENDING: ['CANCELLED'],
    CONFIRMED: ['IN_PROGRESS', 'CANCELLATION_REQUESTED'],
    IN_PROGRESS: ['COMPLETED', 'CANCELLATION_REQUESTED'],
    CANCELLATION_REQUESTED: ['CONFIRMED', 'CANCELLED', 'REFUND_PENDING'],
    CANCELLED: ['REFUND_PENDING']
  }
};

async function getVendorForUser(userId) {
  return Vendor.findOne({ userId }).select('_id');
}

async function canAccessBooking(booking, user) {
  if (user.role === 'ADMIN') return true;
  if (user.role === 'CUSTOMER') return booking.customerId.equals(user._id);
  if (user.role === 'VENDOR') {
    const vendor = await getVendorForUser(user._id);
    return Boolean(vendor && booking.vendorId.equals(vendor._id));
  }
  return false;
}

async function getBookingForUser(id, user) {
  const booking = await Booking.findById(id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }
  if (!(await canAccessBooking(booking, user))) {
    throw new ApiError(403, 'You are not allowed to access this booking');
  }
  return booking;
}

export const listBookings = asyncHandler(async (req, res) => {
  let filter;
  if (req.user.role === 'ADMIN') {
    filter = {};
  } else if (req.user.role === 'CUSTOMER') {
    filter = { customerId: req.user._id };
  } else {
    const vendor = await getVendorForUser(req.user._id);
    if (!vendor) {
      return res.status(200).json(new ApiResponse(200, [], 'Bookings retrieved'));
    }
    filter = { vendorId: vendor._id };
  }

  const bookings = await Booking.find(filter)
    .populate('customerId', 'name email phone')
    .populate('vendorId', 'businessName professions location.city')
    .populate('quoteId', 'items deliverables totalAmount')
    .sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, bookings, 'Bookings retrieved'));
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await getBookingForUser(req.validated.params.id, req.user);
  await booking.populate([
    { path: 'customerId', select: 'name email phone' },
    { path: 'vendorId', select: 'businessName professions location.city' },
    { path: 'quoteId', select: 'items deliverables totalAmount' }
  ]);
  res.status(200).json(new ApiResponse(200, booking, 'Booking retrieved'));
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await getBookingForUser(req.validated.params.id, req.user);
  const { status, cancellationReason } = req.validated.body;

  if (status === 'CONFIRMED' || status === 'REFUNDED') {
    throw new ApiError(403, 'Payment and refund states are updated only by verified gateway events');
  }

  const allowedStatuses = transitionsByRole[req.user.role]?.[booking.status] || [];
  if (!allowedStatuses.includes(status)) {
    throw new ApiError(409, `Transition from ${booking.status} to ${status} is not allowed`);
  }
  if (status === 'CANCELLATION_REQUESTED' && !cancellationReason && !booking.cancellationReason) {
    throw new ApiError(400, 'A cancellation reason is required');
  }
  if (
    status === 'CANCELLED'
    && await Payment.exists({ bookingId: booking._id, status: 'SUCCESS' })
  ) {
    throw new ApiError(409, 'Paid bookings must enter REFUND_PENDING before cancellation');
  }
  if (
    status === 'REFUND_PENDING'
    && !(await Payment.exists({ bookingId: booking._id, status: 'SUCCESS' }))
  ) {
    throw new ApiError(409, 'Only paid bookings can enter REFUND_PENDING');
  }

  const update = { status };
  if (cancellationReason) update.cancellationReason = cancellationReason;
  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, status: booking.status },
    { $set: update },
    { new: true, runValidators: true }
  );
  if (!updatedBooking) {
    throw new ApiError(409, 'Booking status changed; reload and try again');
  }

  res.status(200).json(new ApiResponse(200, updatedBooking, 'Booking status updated'));
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await getBookingForUser(req.validated.params.id, req.user);
  if (req.user.role !== 'CUSTOMER') {
    throw new ApiError(403, 'Only the customer can request booking cancellation');
  }

  let nextStatus;
  if (booking.status === 'PAYMENT_PENDING') {
    nextStatus = 'CANCELLED';
  } else if (['CONFIRMED', 'IN_PROGRESS'].includes(booking.status)) {
    nextStatus = 'CANCELLATION_REQUESTED';
  } else {
    throw new ApiError(409, `Booking in ${booking.status} status cannot be cancelled`);
  }

  const hasSuccessfulPayment = await Payment.exists({
    bookingId: booking._id,
    status: 'SUCCESS'
  });
  if (hasSuccessfulPayment && nextStatus === 'CANCELLED') {
    nextStatus = 'CANCELLATION_REQUESTED';
  }

  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, status: booking.status },
    { $set: { status: nextStatus, cancellationReason: req.validated.body.reason } },
    { new: true, runValidators: true }
  );
  if (!updatedBooking) {
    throw new ApiError(409, 'Booking status changed; reload and try again');
  }

  res.status(200).json(new ApiResponse(200, updatedBooking, 'Booking cancellation updated'));
});
