import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    type: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const portfolioItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const availabilitySchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    status: { type: String, enum: ['booked', 'blocked'], required: true }
  },
  { _id: false }
);

const vendorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    businessName: { type: String, required: true, trim: true, maxlength: 150 },
    logoUrl: { type: String, trim: true },
    coverImageUrl: { type: String, trim: true },
    about: { type: String, trim: true, maxlength: 3000 },
    professions: {
      type: [{
        type: String,
        enum: [
          'Photographer',
          'Caterer',
          'Decorator',
          'Venue',
          'Makeup Artist',
          'Transportation',
          'DJ'
        ]
      }],
      required: true,
      validate: [(items) => items.length > 0, 'At least one profession is required']
    },
    location: {
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      coordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point'
        },
        coordinates: {
          type: [Number],
          required: true,
          validate: {
            validator: (coordinates) => (
              coordinates.length === 2
              && coordinates[0] >= -180
              && coordinates[0] <= 180
              && coordinates[1] >= -90
              && coordinates[1] <= 90
            ),
            message: 'Coordinates must be [longitude, latitude]'
          }
        }
      }
    },
    experienceYears: { type: Number, min: 0, max: 100, default: 0 },
    isLive: { type: Boolean, default: false, index: true },
    verificationStatus: {
      type: String,
      enum: ['Draft', 'Pending', 'Under Review', 'Verified', 'Rejected', 'Suspended'],
      default: 'Draft',
      required: true
    },
    verificationReason: { type: String, trim: true, maxlength: 1000 },
    documents: { type: [documentSchema], default: [] },
    portfolio: { type: [portfolioItemSchema], default: [] },
    availability: { type: [availabilitySchema], default: [] },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

vendorSchema.index({ 'location.coordinates': '2dsphere' });
vendorSchema.index({ businessName: 'text', about: 'text' });
vendorSchema.index({
  'location.city': 1,
  professions: 1,
  verificationStatus: 1,
  ratingAvg: -1
});

export const Vendor = mongoose.model('Vendor', vendorSchema);
