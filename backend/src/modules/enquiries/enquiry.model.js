import mongoose from 'mongoose';

const enquirySchema = new mongoose.Schema(
  {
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
    eventType: { type: String, required: true, trim: true, maxlength: 100 },
    eventDate: { type: Date, required: true },
    location: {
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true }
    },
    guestCount: { type: Number, required: true, min: 1 },
    serviceRequirements: {
      type: [{ type: String, trim: true, maxlength: 500 }],
      default: []
    },
    status: {
      type: String,
      enum: ['OPEN', 'QUOTED', 'CLOSED'],
      default: 'OPEN',
      required: true
    }
  },
  { timestamps: true }
);

export const Enquiry = mongoose.model('Enquiry', enquirySchema);
