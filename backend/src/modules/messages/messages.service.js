import { Conversation } from './conversation.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { ApiError } from '../../utils/ApiError.js';

export async function ensureBookingConversation(booking) {
  const vendor = await Vendor.findById(booking.vendorId).select('userId');
  if (!vendor) {
    throw new ApiError(404, 'Vendor profile for this booking was not found');
  }

  try {
    return await Conversation.findOneAndUpdate(
      { bookingRef: booking._id },
      {
        $setOnInsert: {
          bookingRef: booking._id,
          participants: [booking.customerId, vendor.userId]
        }
      },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
  } catch (error) {
    if (error.code === 11000) {
      const conversation = await Conversation.findOne({ bookingRef: booking._id });
      if (conversation) return conversation;
    }
    throw error;
  }
}
