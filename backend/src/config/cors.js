const LOOPBACK_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
const IPV4_ORIGIN_REGEX = /^https?:\/\/\d{1,3}(\.\d{1,3}){3}(:\d+)?$/;
const EC2_HOSTNAME_REGEX =
  /^https?:\/\/ec2-[\d-]+\.[a-z0-9-]+\.compute\.amazonaws\.com(:\d+)?$/i;
const CLOUDFRONT_ORIGIN_REGEX = /^https:\/\/[a-z0-9-]+\.cloudfront\.net$/i;
const CUSTOM_DOMAIN_REGEX = /^https?:\/\/(www\.)?eventsaarthi\.cv(:\d+)?$/i;

/**
 * Resolves Express / Socket.IO CORS origin configuration from CLIENT_ORIGIN.
 * Preserves explicit CLIENT_ORIGIN entries while permitting loopback, EC2, and CloudFront origins.
 */
export function resolveCorsOrigin() {
  const raw = process.env.CLIENT_ORIGIN?.trim();
  if (!raw) {
    return true;
  }

  const origins = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    return true;
  }

  return (origin, callback) => {
    if (
      !origin ||
      origins.includes(origin) ||
      LOOPBACK_ORIGIN_REGEX.test(origin) ||
      IPV4_ORIGIN_REGEX.test(origin) ||
      EC2_HOSTNAME_REGEX.test(origin) ||
      CLOUDFRONT_ORIGIN_REGEX.test(origin) ||
      CUSTOM_DOMAIN_REGEX.test(origin)
    ) {
      callback(null, true);
      return;
    }

    callback(null, false);
  };
}
