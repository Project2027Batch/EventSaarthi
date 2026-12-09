import mongoose from 'mongoose';
import { createHash } from 'node:crypto';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100
    },
    avatarUrl: {
      type: String,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ['CUSTOMER', 'VENDOR', 'ADMIN'],
      default: 'CUSTOMER',
      required: true
    },
    vendorCategories: {
      type: [
        {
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
        }
      ],
      default: undefined
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    isSuspended: {
      type: Boolean,
      default: false
    },
    refreshToken: {
      type: String,
      select: false
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor'
      }
    ]
  },
  { timestamps: true }
);

userSchema.methods.setRefreshToken = function setRefreshToken(token) {
  this.refreshToken = createHash('sha256').update(token).digest('hex');
};

userSchema.methods.hasRefreshToken = function hasRefreshToken(token) {
  const tokenHash = createHash('sha256').update(token).digest('hex');
  return this.refreshToken === tokenHash;
};

export const User = mongoose.model('User', userSchema);
