import mongoose from 'mongoose';

const callbackRequestSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 150
    },
    eventType: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Wedding'
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100
    },
    preferredTime: {
      type: String,
      trim: true,
      maxlength: 80
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: ['PENDING', 'CONTACTED', 'COMPLETED', 'CLOSED'],
      default: 'PENDING',
      required: true,
      index: true
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: 1000
    }
  },
  { timestamps: true, collection: 'callback_requests' }
);

callbackRequestSchema.index({ createdAt: -1 });

export const CallbackRequest = mongoose.model('CallbackRequest', callbackRequestSchema);
