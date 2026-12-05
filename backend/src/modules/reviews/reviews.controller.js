import { Review } from './review.model.js';
import { Booking } from '../bookings/booking.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createNotification } from '../notifications/notifications.service.js';

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.validated.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }
  if (!booking.customerId.equals(req.user._id)) {
    throw new ApiError(403, 'You are not allowed to review this booking');
  }
  if (booking.status !== 'COMPLETED') {
    throw new ApiError(409, 'Only completed bookings can be reviewed');
  }
  const vendor = await Vendor.findById(booking.vendorId).select('_id userId');
  if (!vendor) {
    throw new ApiError(404, 'Vendor not found');
  }

  const review = await Review.create({
    bookingId: booking._id,
    customerId: req.user._id,
    vendorId: vendor._id,
    rating,
    comment
  });

  const updatedVendor = await Vendor.findByIdAndUpdate(
    vendor._id,
    [
      {
        $set: {
          ratingAvg: {
            $divide: [
              {
                $add: [
                  {
                    $multiply: [
                      { $ifNull: ['$ratingAvg', 0] },
                      { $ifNull: ['$reviewCount', 0] }
                    ]
                  },
                  rating
                ]
              },
              { $add: [{ $ifNull: ['$reviewCount', 0] }, 1] }
            ]
          },
          reviewCount: { $add: [{ $ifNull: ['$reviewCount', 0] }, 1] }
        }
      }
    ],
    { new: true }
  ).select('ratingAvg reviewCount');

  if (!updatedVendor) {
    throw new ApiError(404, 'Vendor not found while updating review statistics');
  }

  await createNotification({
    userId: vendor.userId,
    title: 'New review received',
    message: `A customer left a ${rating}-star review for your business.`,
    type: 'SYSTEM',
    referenceId: review._id
  });

  res.status(201).json(
    new ApiResponse(201, { review, vendor: updatedVendor }, 'Review submitted')
  );
});

export const listVendorReviews = asyncHandler(async (req, res) => {
  const { vendorId } = req.validated.params;
  const { page, limit } = req.validated.query;
  const vendorExists = await Vendor.exists({ _id: vendorId });
  if (!vendorExists) {
    throw new ApiError(404, 'Vendor not found');
  }

  const [reviews, total] = await Promise.all([
    Review.find({ vendorId })
      .populate('customerId', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.countDocuments({ vendorId })
  ]);
  res.status(200).json(
    new ApiResponse(200, {
      reviews,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    }, 'Vendor reviews retrieved')
  );
});
