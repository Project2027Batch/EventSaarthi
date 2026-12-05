import mongoose from 'mongoose';
import { User } from '../auth/user.model.js';
import { Vendor } from '../vendors/vendor.model.js';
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
