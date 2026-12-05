import mongoose from 'mongoose';

const savedAddressSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, required: true, trim: true, maxlength: 500 }
  },
  { _id: true }
);

const eventPlanSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    eventType: { type: String, required: true, trim: true, maxlength: 100 },
    eventDate: { type: Date, required: true },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    guestCount: { type: Number, min: 1, max: 100000 },
    budget: { type: Number, min: 0 },
    notes: { type: String, trim: true, maxlength: 1000 }
  },
  { _id: true, timestamps: true }
);

const customerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    preferredCities: { type: [{ type: String, trim: true, maxlength: 100 }], default: [] },
    preferredEventTypes: { type: [{ type: String, trim: true, maxlength: 100 }], default: [] },
    savedAddresses: { type: [savedAddressSchema], default: [] },
    eventPlans: { type: [eventPlanSchema], default: [] },
    favoriteVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor'
      }
    ]
  },
  { timestamps: true, collection: 'customers' }
);

export const CustomerProfile = mongoose.model('CustomerProfile', customerProfileSchema);
