import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const ALLOWED_UPLOAD_FOLDERS = new Set([
  'vendors/portfolio',
  'vendors/documents',
  'vendors/themes',
  'vendors/covers',
  'uploads'
]);

const PROFESSION_BANNER_SLUGS = {
  Venue: 'venue',
  Caterer: 'caterer',
  Decorator: 'decorator',
  Photographer: 'photographer',
  'Makeup Artist': 'makeup-artist',
  Transportation: 'transportation',
  DJ: 'dj'
};

export function getS3Config() {
  const envBucket =
    process.env.NODE_ENV === 'production'
      ? process.env.AWS_S3_BUCKET_PROD?.trim()
      : process.env.AWS_S3_BUCKET_DEV?.trim();
  const bucket = process.env.AWS_S3_BUCKET?.trim() || envBucket || '';
  const region =
    process.env.AWS_REGION?.trim() ||
    process.env.AWS_DEFAULT_REGION?.trim() ||
    'ap-southeast-2';

  return { bucket, region };
}

export function isS3Configured() {
  return Boolean(getS3Config().bucket);
}

export function getS3BaseUrl() {
  const { bucket, region } = getS3Config();
  if (!bucket) {
    return '';
  }
  return `https://${bucket}.s3.${region}.amazonaws.com`;
}

export function getS3VendorBanners() {
  const baseUrl = getS3BaseUrl();
  if (!baseUrl) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(PROFESSION_BANNER_SLUGS).map(([profession, slug]) => [
      profession,
      `${baseUrl}/vendors/${slug}/banner.jpg`
    ])
  );
}

function createS3Client(region) {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

  if (accessKeyId && secretAccessKey) {
    return new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey }
    });
  }

  return new S3Client({ region });
}

function resolveExtension(originalname = '', mimetype = '') {
  const extFromName = path.extname(originalname).replace('.', '').toLowerCase();
  if (/^[a-z0-9]{2,5}$/.test(extFromName)) {
    return extFromName;
  }
  const map = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'application/pdf': 'pdf'
  };
  return map[mimetype] || 'bin';
}

export async function uploadBufferToS3({ buffer, mimetype, originalname, folder }) {
  const { bucket, region } = getS3Config();
  const safeFolder = ALLOWED_UPLOAD_FOLDERS.has(folder) ? folder : 'vendors/portfolio';
  const ext = resolveExtension(originalname, mimetype);
  const key = `${safeFolder}/${Date.now()}-${randomUUID()}.${ext}`;

  const client = createS3Client(region);
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
      CacheControl: 'public, max-age=31536000'
    })
  );

  return {
    url: `https://${bucket}.s3.${region}.amazonaws.com/${key}`,
    key,
    bucket,
    region,
    format: ext
  };
}
