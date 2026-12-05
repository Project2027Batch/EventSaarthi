import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    quoteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quote',
      required: true,
      unique: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    eventDate: { type: Date, required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        'PAYMENT_PENDING',
        'CONFIRMED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLATION_REQUESTED',
        'CANCELLED',
        'REFUND_PENDING',
        'REFUNDED'
      ],
      default: 'PAYMENT_PENDING',
      required: true
    },
    cancellationReason: { type: String, trim: true, maxlength: 2000 }
  },
  { timestamps: true }
);

export const Booking = mongoose.model('Booking', bookingSchema);
