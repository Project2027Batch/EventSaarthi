import mongoose from 'mongoose';
import { User } from '../auth/user.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { CustomerProfile } from '../../database/models/customer.model.js';
import { ensureCustomerProfile } from '../../database/roleProfiles.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const toggleFavorite = asyncHandler(async (req, res) => {
  const { vendorId } = req.validated.params;
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const vendorExists = await Vendor.exists({ _id: vendorObjectId });

  if (!vendorExists) {
    throw new ApiError(404, 'Vendor not found');
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    [
      {
        $set: {
          favorites: {
            $cond: [
              {
                $in: [
                  vendorObjectId,
                  { $ifNull: ['$favorites', []] }
                ]
              },
              {
                $filter: {
                  input: { $ifNull: ['$favorites', []] },
                  as: 'favorite',
                  cond: { $ne: ['$$favorite', vendorObjectId] }
                }
              },
              {
                $concatArrays: [
                  { $ifNull: ['$favorites', []] },
                  [vendorObjectId]
                ]
              }
            ]
          }
        }
      }
    ],
    { new: true }
  ).select('favorites');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  await CustomerProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { userId: req.user._id, favoriteVendors: user.favorites } },
    { upsert: true, setDefaultsOnInsert: true }
  );

  const isFavorite = user.favorites.some((favoriteId) => favoriteId.equals(vendorObjectId));
  res.status(200).json(
    new ApiResponse(200, { vendorId, isFavorite }, 'Favorite updated')
  );
});

export const listFavorites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select('favorites')
    .populate({ path: 'favorites', select: '-documents -verificationReason' });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.status(200).json(
    new ApiResponse(200, user.favorites.filter(Boolean), 'Favorites retrieved')
  );
});

export const getCustomerProfile = asyncHandler(async (req, res) => {
  const profile = await ensureCustomerProfile(req.user._id, req.user.favorites || []);
  res.status(200).json(new ApiResponse(200, profile, 'Customer profile retrieved'));
});

export const updateCustomerProfile = asyncHandler(async (req, res) => {
  await ensureCustomerProfile(req.user._id);
  const profile = await CustomerProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: req.validated.body },
    { new: true, runValidators: true }
  );
  res.status(200).json(new ApiResponse(200, profile, 'Customer profile updated'));
});

export const createEventPlan = asyncHandler(async (req, res) => {
  await ensureCustomerProfile(req.user._id);
  const profile = await CustomerProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $push: { eventPlans: req.validated.body } },
    { new: true, runValidators: true }
  );
  res.status(201).json(new ApiResponse(201, profile.eventPlans, 'Event plan created'));
});

export const deleteEventPlan = asyncHandler(async (req, res) => {
  const { planId } = req.validated.params;
  const profile = await CustomerProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $pull: { eventPlans: { _id: planId } } },
    { new: true }
  );
  if (!profile) {
    throw new ApiError(404, 'Customer profile not found');
  }
  res.status(200).json(new ApiResponse(200, profile.eventPlans, 'Event plan deleted'));
});
