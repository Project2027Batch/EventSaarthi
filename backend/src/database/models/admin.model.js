import mongoose from 'mongoose';

const adminProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    department: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Platform Governance'
    },
    permissions: {
      type: [{
        type: String,
        enum: [
          'VERIFY_VENDORS',
          'MANAGE_USERS',
          'MODERATE_CATALOG',
          'MANAGE_BOOKINGS',
          'VIEW_ANALYTICS'
        ]
      }],
      default: [
        'VERIFY_VENDORS',
        'MANAGE_USERS',
        'MODERATE_CATALOG',
        'MANAGE_BOOKINGS',
        'VIEW_ANALYTICS'
      ]
    },
    lastLoginAt: { type: Date }
  },
  { timestamps: true, collection: 'admins' }
);

const adminAuditLogSchema = new mongoose.Schema(
  {
    adminUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    targetType: {
      type: String,
      enum: ['VENDOR', 'USER', 'BOOKING', 'PACKAGE', 'CATALOG', 'CALLBACK'],
      required: true,
      index: true
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    details: { type: mongoose.Schema.Types.Mixed }
  },
  { timestamps: true, collection: 'admin_audit_logs' }
);

adminAuditLogSchema.index({ createdAt: -1 });

export const AdminProfile = mongoose.model('AdminProfile', adminProfileSchema);
export const AdminAuditLog = mongoose.model('AdminAuditLog', adminAuditLogSchema);
