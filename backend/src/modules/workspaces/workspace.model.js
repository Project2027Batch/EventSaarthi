import mongoose from 'mongoose';

const workspaceSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    professionType: {
      type: String,
      enum: [
        'Photographer',
        'Caterer',
        'Venue',
        'Decorator',
        'Makeup Artist',
        'Transportation',
        'DJ'
      ],
      required: true
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, discriminatorKey: 'professionType' }
);

workspaceSchema.index({ vendorId: 1, professionType: 1 }, { unique: true });

export const Workspace = mongoose.model('Workspace', workspaceSchema);

const photographerSchema = new mongoose.Schema({
  equipment: { type: [{ type: String, trim: true }], default: [] },
  deliverablesList: { type: [{ type: String, trim: true }], default: [] },
  shootCalendar: {
    type: [{
      date: { type: Date, required: true },
      clientName: { type: String, required: true, trim: true },
      notes: { type: String, trim: true }
    }],
    default: []
  }
});

const catererSchema = new mongoose.Schema({
  perPlatePricing: {
    min: { type: Number, required: true, min: 0 },
    max: { type: Number, required: true, min: 0 }
  },
  menuItems: {
    type: [{
      name: { type: String, required: true, trim: true },
      category: { type: String, required: true, trim: true },
      isVeg: { type: Boolean, required: true }
    }],
    default: []
  },
  staffCount: { type: Number, required: true, min: 0 }
});

const venueSchema = new mongoose.Schema({
  halls: {
    type: [{
      name: { type: String, required: true, trim: true },
      capacity: { type: Number, required: true, min: 1 },
      pricePerDay: { type: Number, required: true, min: 0 }
    }],
    default: []
  },
  facilities: { type: [{ type: String, trim: true }], default: [] }
});

const decoratorSchema = new mongoose.Schema({
  themes: {
    type: [{
      name: { type: String, required: true, trim: true },
      basePrice: { type: Number, required: true, min: 0 },
      images: { type: [{ type: String, trim: true }], default: [] }
    }],
    default: []
  },
  materialsInventory: { type: [{ type: String, trim: true }], default: [] }
});

const makeupArtistSchema = new mongoose.Schema({
  specialties: { type: [{ type: String, trim: true }], default: [] },
  kitBrands: { type: [{ type: String, trim: true }], default: [] },
  sessionRate: { type: Number, min: 0, default: 0 },
  trialAvailable: { type: Boolean, default: true }
});

const transportationSchema = new mongoose.Schema({
  fleet: {
    type: [{
      vehicleType: { type: String, required: true, trim: true },
      model: { type: String, required: true, trim: true },
      capacity: { type: Number, required: true, min: 1 },
      pricePerDay: { type: Number, required: true, min: 0 }
    }],
    default: []
  },
  serviceAreas: { type: [{ type: String, trim: true }], default: [] }
});

const djSchema = new mongoose.Schema({
  genres: { type: [{ type: String, trim: true }], default: [] },
  soundEquipment: { type: [{ type: String, trim: true }], default: [] },
  lightingIncluded: { type: Boolean, default: true },
  basePackageHours: { type: Number, min: 1, default: 4 }
});

export const PhotographerWorkspace = Workspace.discriminator(
  'PhotographerWorkspace',
  photographerSchema,
  'Photographer'
);
export const CatererWorkspace = Workspace.discriminator(
  'CatererWorkspace',
  catererSchema,
  'Caterer'
);
export const VenueWorkspace = Workspace.discriminator(
  'VenueWorkspace',
  venueSchema,
  'Venue'
);
export const DecoratorWorkspace = Workspace.discriminator(
  'DecoratorWorkspace',
  decoratorSchema,
  'Decorator'
);
export const MakeupArtistWorkspace = Workspace.discriminator(
  'MakeupArtistWorkspace',
  makeupArtistSchema,
  'Makeup Artist'
);
export const TransportationWorkspace = Workspace.discriminator(
  'TransportationWorkspace',
  transportationSchema,
  'Transportation'
);
export const DjWorkspace = Workspace.discriminator(
  'DjWorkspace',
  djSchema,
  'DJ'
);

export const workspaceModels = {
  Photographer: PhotographerWorkspace,
  Caterer: CatererWorkspace,
  Venue: VenueWorkspace,
  Decorator: DecoratorWorkspace,
  'Makeup Artist': MakeupArtistWorkspace,
  Transportation: TransportationWorkspace,
  DJ: DjWorkspace
};
