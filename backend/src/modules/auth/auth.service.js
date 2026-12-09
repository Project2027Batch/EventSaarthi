import jwt from 'jsonwebtoken';

/**
 * Issues a signed access and refresh token pair for a user id.
 */
export function createAuthTokens(userId) {
  const accessToken = jwt.sign(
    {},
    process.env.JWT_ACCESS_SECRET,
    { subject: userId.toString(), expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  );
  const refreshToken = jwt.sign(
    {},
    process.env.JWT_REFRESH_SECRET,
    { subject: userId.toString(), expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

  return { accessToken, refreshToken };
}

/**
 * Serializes a User document into the public response shape.
 */
export function serializePublicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    city: user.city,
    avatarUrl: user.avatarUrl,
    role: user.role,
    ...(Array.isArray(user.vendorCategories) && user.vendorCategories.length > 0
      ? { vendorCategories: user.vendorCategories }
      : {}),
    isVerified: user.isVerified,
    isSuspended: Boolean(user.isSuspended)
  };
}
