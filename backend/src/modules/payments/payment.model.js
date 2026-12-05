import mongoose from 'mongoose';

const refundDetailsSchema = new mongoose.Schema(
  {
    refundId: { type: String, trim: true },
    amount: { type: Number, min: 0 },
    reason: { type: String, trim: true, maxlength: 1000 },
    processedAt: { type: Date }
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true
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
    transactionId: { type: String, trim: true, sparse: true, unique: true },
    gatewayOrderId: { type: String, required: true, unique: true },
    gatewayMode: { type: String, enum: ['razorpay', 'mock'], required: true },
    amount: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    vendorAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
      required: true
    },
    refundDetails: { type: refundDetailsSchema },
    mockPaymentId: { type: String, select: false }
  },
  { timestamps: true }
);

export const Payment = mongoose.model('Payment', paymentSchema);
