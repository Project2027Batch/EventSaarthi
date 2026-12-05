import cloudinary, { isCloudinaryConfigured } from '../../config/cloudinary.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { hasValidFileSignature } from './upload.middleware.js';

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'A file is required');
  }
  if (!hasValidFileSignature(req.file)) {
    throw new ApiError(415, 'File content does not match an allowed image or PDF type');
  }
  if (!isCloudinaryConfigured()) {
    throw new ApiError(503, 'Cloudinary credentials are not configured');
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'eventsaarthi', resource_type: 'auto' },
      (error, uploadedFile) => {
        if (error) {
          return reject(error);
        }
        return resolve(uploadedFile);
      }
    );
    stream.end(req.file.buffer);
  });

  res.status(201).json(
    new ApiResponse(201, {
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      size: result.bytes
    }, 'File uploaded')
  );
});
