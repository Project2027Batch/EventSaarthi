import mongoose from 'mongoose';

const showcaseImageSchema = new mongoose.Schema(
  {
    imageUrl: {
      type: String,
      required: true,
      trim: true
    },
    caption: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    position: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

showcaseImageSchema.index({ position: 1, createdAt: 1 });

export const ShowcaseImage = mongoose.model('ShowcaseImage', showcaseImageSchema);
