import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true
    },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 3000 },
    price: { type: Number, required: true, min: 0 },
    duration: { type: String, required: true, trim: true, maxlength: 100 },
    deliverables: {
      type: [{ type: String, trim: true, maxlength: 300 }],
      default: []
    }
  },
  { timestamps: true }
);

export const Package = mongoose.model('Package', packageSchema);
