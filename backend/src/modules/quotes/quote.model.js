import mongoose from 'mongoose';

const quoteItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000 },
    price: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const quoteSchema = new mongoose.Schema(
  {
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: true
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    items: { type: [quoteItemSchema], required: true, validate: [(items) => items.length > 0] },
    totalAmount: { type: Number, required: true, min: 0 },
    deliverables: {
      type: [{ type: String, trim: true, maxlength: 300 }],
      default: []
    },
    validUntil: { type: Date, required: true },
    status: {
      type: String,
      enum: ['QUOTE_SENT', 'NEGOTIATION', 'ACCEPTED', 'REJECTED'],
      default: 'QUOTE_SENT',
      required: true
    },
    customerRequest: { type: String, trim: true, maxlength: 2000 }
  },
  { timestamps: true }
);

quoteSchema.index({ enquiryId: 1, vendorId: 1 }, { unique: true });
quoteSchema.index(
  { enquiryId: 1 },
  { unique: true, partialFilterExpression: { status: 'ACCEPTED' } }
);

export const Quote = mongoose.model('Quote', quoteSchema);
