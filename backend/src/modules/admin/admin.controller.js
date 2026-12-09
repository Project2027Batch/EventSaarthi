import { User } from '../auth/user.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { Package } from '../vendors/package.model.js';
import { CallbackRequest } from '../callbacks/callback.model.js';
import { recordAdminAudit } from '../../database/roleProfiles.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createNotification } from '../notifications/notifications.service.js';
import {
  getPlatformAnalytics,
  queryAdminAuditLogs,
  queryAllBookings,
  queryAllEnquiries,
  queryAllPackages,
  queryAllUsers,
  queryAllVendors,
  queryCallbackRequests
} from './admin.service.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const analytics = await getPlatformAnalytics();
  res.status(200).json(new ApiResponse(200, analytics, 'Platform analytics retrieved'));
});

export const listVendors = asyncHandler(async (req, res) => {
  const result = await queryAllVendors(req.validated.query);
  res.status(200).json(new ApiResponse(200, result, 'Vendors retrieved'));
});

export const listPendingVendors = asyncHandler(async (req, res) => {
  const vendors = await Vendor.find({
    verificationStatus: { $in: ['Pending', 'Under Review'] }
  })
    .populate('userId', 'name email phone')
    .sort({ updatedAt: 1 });
  res.status(200).json(new ApiResponse(200, vendors, 'Pending vendors retrieved'));
});

export const verifyVendor = asyncHandler(async (req, res) => {
  const { verificationStatus, reason } = req.validated.body;
  const vendor = await Vendor.findByIdAndUpdate(
    req.validated.params.id,
    {
      $set: {
        verificationStatus,
        ...(reason !== undefined ? { verificationReason: reason } : {})
      },
      ...(reason === undefined ? { $unset: { verificationReason: 1 } } : {})
    },
    { new: true, runValidators: true }
  ).populate('userId', 'name email phone');

  if (!vendor) {
    throw new ApiError(404, 'Vendor profile not found');
  }

  if (vendor.userId?._id) {
    await createNotification({
      userId: vendor.userId._id,
      title: `Vendor status: ${verificationStatus}`,
      message: reason
        ? `Your vendor verification status was updated to ${verificationStatus}: ${reason}`
        : `Your vendor verification status was updated to ${verificationStatus}.`,
      type: 'SYSTEM',
      referenceId: vendor._id
    });
  }

  await recordAdminAudit({
    adminUserId: req.user._id,
    action: `VENDOR_${verificationStatus.toUpperCase()}`,
    targetType: 'VENDOR',
    targetId: vendor._id,
    details: { verificationStatus, reason: reason || null }
  });

  res.status(200).json(new ApiResponse(200, vendor, 'Vendor verification updated'));
});

export const listUsers = asyncHandler(async (req, res) => {
  const result = await queryAllUsers(req.validated.query);
  res.status(200).json(new ApiResponse(200, result, 'Users retrieved'));
});

export const updateUserAccess = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const updates = req.validated.body;

  if (req.user._id.equals(id) && (updates.isSuspended === true || (updates.role && updates.role !== 'ADMIN'))) {
    throw new ApiError(400, 'You cannot suspend or demote your own administrator account');
  }

  const updateQuery = { $set: updates };
  if (updates.isSuspended === true) {
    updateQuery.$unset = { refreshToken: 1 };
  }

  const user = await User.findByIdAndUpdate(id, updateQuery, {
    new: true,
    runValidators: true
  }).select('-passwordHash -refreshToken');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  await recordAdminAudit({
    adminUserId: req.user._id,
    action: 'USER_ACCESS_UPDATED',
    targetType: 'USER',
    targetId: user._id,
    details: updates
  });

  res.status(200).json(new ApiResponse(200, user, 'User access updated'));
});

export const listAllBookings = asyncHandler(async (req, res) => {
  const result = await queryAllBookings(req.validated.query);
  res.status(200).json(new ApiResponse(200, result, 'Platform bookings retrieved'));
});

export const listAllEnquiries = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page || '1', 10) || 1;
  const limit = Math.min(100, Number.parseInt(req.query.limit || '20', 10) || 20);
  const status = req.query.status || undefined;
  const result = await queryAllEnquiries({ status, page, limit });
  res.status(200).json(new ApiResponse(200, result, 'Platform enquiries retrieved'));
});

export const listAllPackages = asyncHandler(async (req, res) => {
  const result = await queryAllPackages(req.validated.query);
  res.status(200).json(new ApiResponse(200, result, 'Platform packages retrieved'));
});

export const deletePackageByAdmin = asyncHandler(async (req, res) => {
  const deleted = await Package.findByIdAndDelete(req.validated.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Package not found');
  }
  await recordAdminAudit({
    adminUserId: req.user._id,
    action: 'PACKAGE_REMOVED',
    targetType: 'PACKAGE',
    targetId: deleted._id,
    details: { title: deleted.title, vendorId: deleted.vendorId }
  });
  res.status(200).json(new ApiResponse(200, deleted, 'Package removed'));
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page || '1', 10) || 1;
  const limit = Math.min(100, Number.parseInt(req.query.limit || '25', 10) || 25);
  const result = await queryAdminAuditLogs({ page, limit });
  res.status(200).json(new ApiResponse(200, result, 'Audit logs retrieved'));
});

export const listCallbackRequests = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page || '1', 10) || 1;
  const limit = Math.min(100, Number.parseInt(req.query.limit || '20', 10) || 20);
  const status = req.query.status || undefined;
  const result = await queryCallbackRequests({ status, page, limit });
  res.status(200).json(new ApiResponse(200, result, 'Callback requests retrieved'));
});

export const updateCallbackRequest = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.validated.body;
  const updated = await CallbackRequest.findByIdAndUpdate(
    req.validated.params.id,
    {
      $set: {
        status,
        ...(adminNote !== undefined ? { adminNote } : {})
      }
    },
    { new: true, runValidators: true }
  );
  if (!updated) {
    throw new ApiError(404, 'Callback request not found');
  }
  await recordAdminAudit({
    adminUserId: req.user._id,
    action: `CALLBACK_${status}`,
    targetType: 'CALLBACK',
    targetId: updated._id,
    details: { status, adminNote: adminNote || null }
  });
  res.status(200).json(new ApiResponse(200, updated, 'Callback request updated'));
});
