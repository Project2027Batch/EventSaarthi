import { Enquiry } from './enquiry.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createNotification } from '../notifications/notifications.service.js';

export const createEnquiry = asyncHandler(async (req, res) => {
  const { vendorId, ...enquiryData } = req.validated.body;
  const vendor = await Vendor.findOne({
    _id: vendorId,
    verificationStatus: 'Verified'
  }).select('_id userId');

  if (!vendor) {
    throw new ApiError(404, 'Verified vendor not found');
  }

  const enquiry = await Enquiry.create({
    ...enquiryData,
    vendorId: vendor._id,
    customerId: req.user._id
  });
  await createNotification({
    userId: vendor.userId,
    title: 'New enquiry received',
    message: 'A customer sent you a new event enquiry.',
    type: 'ENQUIRY',
    referenceId: enquiry._id
  });
  res.status(201).json(new ApiResponse(201, enquiry, 'Enquiry created'));
});

export const listEnquiries = asyncHandler(async (req, res) => {
  let filter;

  if (req.user.role === 'CUSTOMER') {
    filter = { customerId: req.user._id };
  } else {
    const vendor = await Vendor.findOne({ userId: req.user._id }).select('_id');
    if (!vendor) {
      return res.status(200).json(new ApiResponse(200, [], 'Enquiries retrieved'));
    }
    filter = { vendorId: vendor._id };
  }

  const enquiries = await Enquiry.find(filter)
    .populate('vendorId', 'businessName professions location.city verificationStatus')
    .populate('customerId', 'name email phone')
    .sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, enquiries, 'Enquiries retrieved'));
});

export const getEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.validated.params.id)
    .populate('vendorId', 'businessName professions location.city verificationStatus')
    .populate('customerId', 'name email phone');
  if (!enquiry) {
    throw new ApiError(404, 'Enquiry not found');
  }

  const isCustomer = req.user.role === 'CUSTOMER'
    && enquiry.customerId._id.equals(req.user._id);
  const vendor = req.user.role === 'VENDOR'
    ? await Vendor.findOne({ userId: req.user._id }).select('_id')
    : null;
  const isVendor = vendor && enquiry.vendorId._id.equals(vendor._id);

  if (!isCustomer && !isVendor) {
    throw new ApiError(403, 'You are not allowed to view this enquiry');
  }

  res.status(200).json(new ApiResponse(200, enquiry, 'Enquiry retrieved'));
});
