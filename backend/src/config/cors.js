/**
 * Resolves Express / Socket.IO CORS origin configuration from CLIENT_ORIGIN.
 * Supports comma-separated origins in .env or falls back to reflecting origin in development.
 */
export function resolveCorsOrigin() {
  const raw = process.env.CLIENT_ORIGIN?.trim();
  if (!raw) {
    return true;
  }
  const origins = raw.split(',').map((item) => item.trim()).filter(Boolean);
  if (origins.length === 0) {
    return true;
  }
  return origins.length === 1 ? origins[0] : origins;
}
