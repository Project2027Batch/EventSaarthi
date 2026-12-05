import jwt from 'jsonwebtoken';
import { User } from '../modules/auth/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const verifyJWT = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice(7)
    : null;

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired access token');
  }

  const user = await User.findById(payload.sub).select('-passwordHash -refreshToken');
  if (!user) {
    throw new ApiError(401, 'User no longer exists');
  }
  if (user.isSuspended) {
    throw new ApiError(403, 'This account has been suspended by an administrator');
  }

  req.user = user;
  next();
});
