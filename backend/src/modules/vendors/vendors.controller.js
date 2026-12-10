import { Vendor } from './vendor.model.js';
import { Package } from './package.model.js';
import { Service } from '../catalog/service.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  escapeRegex,
  getVendorOverviewMetrics,
  getVendorProfileByUserId,
  resolveCatalogServiceIds
} from './vendors.service.js';

function sendEmptyVendorResults(res, page, limit) {
  return res.status(200).json(
    new ApiResponse(200, {
      vendors: [],
      pagination: { page, limit, total: 0, totalPages: 0 }
    }, 'Vendors retrieved')
  );
}

export const listVendors = asyncHandler(async (req, res) => {
  const {
    keyword,
    city,
    categoryId,
    serviceId,
    profession,
    minPrice,
    maxPrice,
    minRating,
    verifiedOnly,
    liveOnly,
    availableDate,
    sortBy,
    page,
    limit
  } = req.validated.query;
  const vendorFilter = {};

  if (liveOnly) {
    vendorFilter.isLive = true;
    vendorFilter.verificationStatus = { $nin: ['Suspended', 'Rejected'] };
    vendorFilter.$or = [
      { coverImageUrl: { $exists: true, $nin: [null, ''] } },
      { 'portfolio.0': { $exists: true } }
    ];
  } else if (verifiedOnly) {
    vendorFilter.verificationStatus = 'Verified';
  } else {
    vendorFilter.verificationStatus = { $nin: ['Suspended', 'Rejected'] };
    vendorFilter.$or = [{ isLive: true }, { verificationStatus: 'Verified' }];
  }
  if (city) {
    vendorFilter['location.city'] = {
      $regex: `^${escapeRegex(city)}$`,
      $options: 'i'
    };
  }
  if (profession) {
    vendorFilter.professions = profession;
  }
  if (minRating !== undefined) {
    vendorFilter.ratingAvg = { $gte: minRating };
  }
  if (keyword) {
    vendorFilter.$text = { $search: keyword };
  }
  if (availableDate) {
    const dayStart = new Date(availableDate);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
    vendorFilter.availability = {
      $not: {
        $elemMatch: {
          date: { $gte: dayStart, $lt: dayEnd }
        }
      }
    };
  }

  const serviceIds = await resolveCatalogServiceIds(categoryId, serviceId);
  if (serviceIds && serviceIds.length === 0) {
    return sendEmptyVendorResults(res, page, limit);
  }

  const packageFilter = {};
  if (serviceIds) {
    packageFilter.serviceId = { $in: serviceIds };
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    packageFilter.price = {};
    if (minPrice !== undefined) packageFilter.price.$gte = minPrice;
    if (maxPrice !== undefined) packageFilter.price.$lte = maxPrice;
  }
  const requireMatchingPackage = Boolean(
    liveOnly || serviceIds || minPrice !== undefined || maxPrice !== undefined
  );

  const sort = {
    rating: { ratingAvg: -1, reviewCount: -1, _id: 1 },
    price_asc: { hasPackages: -1, minPackagePrice: 1, _id: 1 },
    price_desc: { hasPackages: -1, minPackagePrice: -1, _id: 1 },
    experience: { experienceYears: -1, ratingAvg: -1, _id: 1 }
  }[sortBy];

  const results = await Vendor.aggregate([
    { $match: vendorFilter },
    {
      $lookup: {
        from: Package.collection.name,
        let: { vendorId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$vendorId', '$$vendorId'] } } },
          ...(Object.keys(packageFilter).length ? [{ $match: packageFilter }] : []),
          {
            $group: {
              _id: null,
              minPrice: { $min: '$price' },
              maxPrice: { $max: '$price' },
              count: { $sum: 1 }
            }
          }
        ],
        as: 'packageStats'
      }
    },
    {
      $addFields: {
        packageCount: {
          $ifNull: [{ $arrayElemAt: ['$packageStats.count', 0] }, 0]
        },
        minPackagePrice: { $arrayElemAt: ['$packageStats.minPrice', 0] },
        maxPackagePrice: { $arrayElemAt: ['$packageStats.maxPrice', 0] }
      }
    },
    { $addFields: { hasPackages: { $gt: ['$packageCount', 0] } } },
    ...(requireMatchingPackage ? [{ $match: { packageCount: { $gt: 0 } } }] : []),
    {
      $facet: {
        vendors: [
          { $sort: sort },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              documents: 0,
              verificationReason: 0,
              packageStats: 0,
              hasPackages: 0
            }
          }
        ],
        metadata: [{ $count: 'total' }]
      }
    }
  ]);
  const result = results[0] || { vendors: [], metadata: [] };
  const total = result.metadata[0]?.total || 0;

  res.status(200).json(
    new ApiResponse(200, {
      vendors: result.vendors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }, 'Vendors retrieved')
  );
});

export const getMyVendor = asyncHandler(async (req, res) => {
  const vendorProfile = await getVendorProfileByUserId(req.user._id);
  res.status(200).json(
    new ApiResponse(200, vendorProfile, 'Vendor profile retrieved')
  );
});

export const getMyVendorOverview = asyncHandler(async (req, res) => {
  const metrics = await getVendorOverviewMetrics(req.user._id);
  res.status(200).json(
    new ApiResponse(200, metrics, 'Vendor overview retrieved')
  );
});

export const getVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.validated.params.id)
    .select('-documents -verificationReason')
    .lean();
  if (!vendor) {
    throw new ApiError(404, 'Vendor not found');
  }

  const packages = await Package.find({ vendorId: vendor._id })
    .populate({ path: 'serviceId', select: 'name slug categoryId eventTypes' })
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json(
    new ApiResponse(200, { ...vendor, packages }, 'Vendor profile retrieved')
  );
});

export const compareVendors = asyncHandler(async (req, res) => {
  const vendorIds = req.validated.body.vendorIds.map((vendorId) => vendorId.toLowerCase());
  const vendors = await Vendor.find({ _id: { $in: vendorIds } })
    .select('-documents -verificationReason')
    .lean();

  if (vendors.length !== vendorIds.length) {
    throw new ApiError(404, 'One or more vendors were not found');
  }

  const packageStats = await Package.aggregate([
    { $match: { vendorId: { $in: vendors.map((vendor) => vendor._id) } } },
    {
      $group: {
        _id: '$vendorId',
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
        packagesCount: { $sum: 1 }
      }
    }
  ]);
  const packagesByVendor = new Map(
    packageStats.map((stats) => [stats._id.toString(), stats])
  );
  const vendorsById = new Map(vendors.map((vendor) => [vendor._id.toString(), vendor]));
  const comparison = vendorIds.map((vendorId) => {
    const vendor = vendorsById.get(vendorId);
    const stats = packagesByVendor.get(vendorId);
    return {
      vendorId: vendor._id,
      businessName: vendor.businessName,
      priceRange: {
        min: stats?.minPrice ?? null,
        max: stats?.maxPrice ?? null
      },
      ratingAvg: vendor.ratingAvg,
      reviewCount: vendor.reviewCount,
      experienceYears: vendor.experienceYears,
      professions: vendor.professions,
      city: vendor.location.city,
      verificationStatus: vendor.verificationStatus,
      packagesCount: stats?.packagesCount ?? 0
    };
  });

  res.status(200).json(
    new ApiResponse(200, { vendors: comparison }, 'Vendor comparison retrieved')
  );
});

export const createVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.create({
    ...req.validated.body,
    userId: req.user._id
  });
  res.status(201).json(new ApiResponse(201, vendor, 'Vendor profile created'));
});

export const updateVendor = asyncHandler(async (req, res) => {
  const { submitForVerification, goLive, ...profileUpdates } = req.validated.body;
  const vendor = await Vendor.findOne({
    _id: req.validated.params.id,
    userId: req.user._id
  });

  if (!vendor) {
    throw new ApiError(404, 'Vendor profile not found');
  }

  if (vendor.verificationStatus === 'Suspended') {
    throw new ApiError(403, 'Suspended vendor profiles cannot be updated');
  }

  Object.assign(vendor, profileUpdates);

  if (submitForVerification) {
    const resultingBusinessName = profileUpdates.businessName || vendor.businessName;
    const resultingProfessions = profileUpdates.professions || vendor.professions;
    const resultingLocation = profileUpdates.location || vendor.location;
    const hasLocation = Boolean(
      resultingLocation?.city
      && resultingLocation?.state
      && resultingLocation?.address
      && resultingLocation?.coordinates?.coordinates?.length === 2
    );

    if (!resultingBusinessName || !resultingProfessions?.length || !hasLocation) {
      throw new ApiError(
        400,
        'Business name, profession, and complete location are required for verification'
      );
    }

    if (!['Draft', 'Rejected'].includes(vendor.verificationStatus)) {
      throw new ApiError(409, 'This vendor profile cannot be submitted in its current status');
    }

    vendor.verificationStatus = 'Pending';
    vendor.verificationReason = undefined;
  }

  if (goLive) {
    const hasValidLocation = Boolean(
      vendor.location?.city
      && vendor.location.city !== 'Not specified'
      && vendor.location?.state
      && vendor.location.state !== 'Not specified'
      && vendor.location?.address
      && vendor.location.address !== 'Not specified'
    );
    const hasPortfolio = Boolean(
      vendor.coverImageUrl
      || (Array.isArray(vendor.portfolio) && vendor.portfolio.length > 0)
    );
    const packageCount = await Package.countDocuments({ vendorId: vendor._id });

    if (!vendor.businessName || !vendor.professions?.length || !hasValidLocation) {
      throw new ApiError(400, 'Complete your Profile section before going live');
    }
    if (!hasPortfolio) {
      throw new ApiError(400, 'Upload a cover or reference image in Portfolio before going live');
    }
    if (packageCount < 1) {
      throw new ApiError(400, 'Publish your service package in Packages before going live');
    }

    vendor.isLive = true;
    if (vendor.verificationStatus === 'Draft') {
      vendor.verificationStatus = 'Pending';
    }
  }

  await vendor.save();
  res.status(200).json(new ApiResponse(200, vendor, 'Vendor profile updated'));
});

export const createPackage = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findOne({
    _id: req.validated.params.id,
    userId: req.user._id
  });
  if (!vendor) {
    throw new ApiError(404, 'Vendor profile not found');
  }

  const existingPackageCount = await Package.countDocuments({ vendorId: vendor._id });
  if (existingPackageCount >= 1) {
    throw new ApiError(
      409,
      'Only one package is allowed per vendor. Edit or delete your existing package.'
    );
  }

  const { serviceId, ...packageData } = req.validated.body;
  const service = await Service.findOne({ _id: serviceId, isActive: true });
  if (!service) {
    throw new ApiError(400, 'An active service is required');
  }

  const vendorPackage = await Package.create({
    ...packageData,
    serviceId,
    vendorId: vendor._id
  });
  res.status(201).json(new ApiResponse(201, vendorPackage, 'Package created'));
});

export const updatePackage = asyncHandler(async (req, res) => {
  const { id: vendorId, packageId } = req.validated.params;
  const vendor = await Vendor.findOne({ _id: vendorId, userId: req.user._id }).select('_id');
  if (!vendor) {
    throw new ApiError(404, 'Vendor profile not found');
  }

  const { serviceId, ...updates } = req.validated.body;
  if (serviceId) {
    const service = await Service.findOne({ _id: serviceId, isActive: true });
    if (!service) {
      throw new ApiError(400, 'An active service is required');
    }
  }

  const setFields = { ...updates, ...(serviceId ? { serviceId } : {}) };
  const unsetFields = {};
  if (updates.description === null) {
    delete setFields.description;
    unsetFields.description = 1;
  }

  const updateQuery = {};
  if (Object.keys(setFields).length) updateQuery.$set = setFields;
  if (Object.keys(unsetFields).length) updateQuery.$unset = unsetFields;

  const updated = await Package.findOneAndUpdate(
    { _id: packageId, vendorId: vendor._id },
    updateQuery,
    { new: true, runValidators: true }
  ).populate({ path: 'serviceId', select: 'name slug categoryId eventTypes' });

  if (!updated) {
    throw new ApiError(404, 'Package not found');
  }

  res.status(200).json(new ApiResponse(200, updated, 'Package updated'));
});

export const deletePackage = asyncHandler(async (req, res) => {
  const { id: vendorId, packageId } = req.validated.params;
  const vendor = await Vendor.findOne({ _id: vendorId, userId: req.user._id }).select('_id');
  if (!vendor) {
    throw new ApiError(404, 'Vendor profile not found');
  }

  const deleted = await Package.findOneAndDelete({
    _id: packageId,
    vendorId: vendor._id
  });
  if (!deleted) {
    throw new ApiError(404, 'Package not found');
  }

  res.status(200).json(new ApiResponse(200, deleted, 'Package deleted'));
});

export const listPackages = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.validated.params.id);
  if (!vendor) {
    throw new ApiError(404, 'Vendor packages not found');
  }
  const packages = await Package.find({ vendorId: vendor._id })
    .populate({ path: 'serviceId', select: 'name slug categoryId eventTypes' })
    .sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, packages, 'Packages retrieved'));
});
