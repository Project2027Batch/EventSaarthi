import cloudinary, { isCloudinaryConfigured } from '../../config/cloudinary.js';
import {
  getS3BaseUrl,
  getS3Config,
  getS3VendorBanners,
  isS3Configured,
  uploadBufferToS3
} from '../../config/s3.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { hasValidFileSignature } from './upload.middleware.js';

export const getMediaConfig = asyncHandler(async (req, res) => {
  const { bucket, region } = getS3Config();
  res.status(200).json(
    new ApiResponse(
      200,
      {
        provider: isS3Configured() ? 's3' : isCloudinaryConfigured() ? 'cloudinary' : 'none',
        bucket: bucket || null,
        region,
        baseUrl: getS3BaseUrl() || null,
        banners: getS3VendorBanners()
      },
      'Media configuration retrieved'
    )
  );
});

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'A file is required');
  }
  if (!hasValidFileSignature(req.file)) {
    throw new ApiError(415, 'File content does not match an allowed image or PDF type');
  }

  if (isS3Configured()) {
    const folder = req.body?.folder || req.query?.folder || 'vendors/portfolio';
    const result = await uploadBufferToS3({
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      originalname: req.file.originalname,
      folder
    });

    res.status(201).json(
      new ApiResponse(
        201,
        {
          url: result.url,
          publicId: result.key,
          format: result.format,
          size: req.file.size,
          bucket: result.bucket,
          provider: 's3'
        },
        'File uploaded to S3'
      )
    );
    return;
  }

  if (!isCloudinaryConfigured()) {
    throw new ApiError(503, 'Storage credentials (AWS S3 or Cloudinary) are not configured');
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
    new ApiResponse(
      201,
      {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        size: result.bytes
      },
      'File uploaded'
    )
  );
});
