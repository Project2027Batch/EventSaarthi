import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ShowcaseImage } from './showcase.model.js';

export const MAX_SHOWCASE_IMAGES = 12;

async function normalizePositions() {
  const remaining = await ShowcaseImage.find({}).sort({ position: 1, createdAt: 1 }).select('_id position');
  if (remaining.length === 0) return [];

  const ops = remaining.map((item, idx) => ({
    updateOne: {
      filter: { _id: item._id },
      update: { $set: { position: idx } }
    }
  }));

  await ShowcaseImage.bulkWrite(ops);
  return ShowcaseImage.find({}).sort({ position: 1, createdAt: 1 }).lean();
}

export const listPublicShowcaseImages = asyncHandler(async (req, res) => {
  const images = await ShowcaseImage.find({})
    .sort({ position: 1, createdAt: 1 })
    .limit(MAX_SHOWCASE_IMAGES)
    .lean();

  res.status(200).json(
    new ApiResponse(200, images, 'Public showcase images retrieved')
  );
});

export const createShowcaseImage = asyncHandler(async (req, res) => {
  const existingCount = await ShowcaseImage.countDocuments();
  if (existingCount >= MAX_SHOWCASE_IMAGES) {
    throw new ApiError(400, `Maximum ${MAX_SHOWCASE_IMAGES} showcase images allowed`);
  }

  const { imageUrl, caption } = req.validated.body;
  const created = await ShowcaseImage.create({
    imageUrl,
    caption: caption || '',
    position: existingCount,
    createdBy: req.user._id
  });

  res.status(201).json(
    new ApiResponse(201, created, 'Showcase image added')
  );
});

export const updateShowcaseImage = asyncHandler(async (req, res) => {
  const updated = await ShowcaseImage.findByIdAndUpdate(
    req.validated.params.id,
    { $set: req.validated.body },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new ApiError(404, 'Showcase image not found');
  }

  res.status(200).json(
    new ApiResponse(200, updated, 'Showcase image updated')
  );
});

export const reorderShowcaseImages = asyncHandler(async (req, res) => {
  const { orderedIds } = req.validated.body;
  const uniqueIds = [...new Set(orderedIds)];
  if (uniqueIds.length !== orderedIds.length) {
    throw new ApiError(400, 'Duplicate image ids provided in reorder payload');
  }

  const existing = await ShowcaseImage.find({ _id: { $in: orderedIds } }).select('_id').lean();
  if (existing.length !== orderedIds.length) {
    throw new ApiError(404, 'One or more showcase images were not found');
  }

  await ShowcaseImage.bulkWrite(
    orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { position: index } }
      }
    }))
  );

  const ordered = await normalizePositions();
  res.status(200).json(
    new ApiResponse(200, ordered, 'Showcase order updated')
  );
});

export const deleteShowcaseImage = asyncHandler(async (req, res) => {
  const deleted = await ShowcaseImage.findByIdAndDelete(req.validated.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Showcase image not found');
  }

  const remaining = await normalizePositions();
  res.status(200).json(
    new ApiResponse(200, remaining, 'Showcase image removed')
  );
});
