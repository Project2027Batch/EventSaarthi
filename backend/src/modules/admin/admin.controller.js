import { Vendor } from '../vendors/vendor.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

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
  res.status(200).json(new ApiResponse(200, vendor, 'Vendor verification updated'));
});
