import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './user.model.js';
import { createAuthTokens, serializePublicUser } from './auth.service.js';
import {
  ensureAdminProfile,
  ensureCustomerProfile
} from '../../database/roleProfiles.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, city, password, role, vendorCategories } = req.validated.body;
  const passwordHash = await bcrypt.hash(
    password,
    Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10)
  );
  const user = await User.create({
    name,
    email,
    phone,
    city,
    passwordHash,
    role,
    ...(role === 'VENDOR' && vendorCategories?.length ? { vendorCategories } : {})
  });
  if (user.role === 'CUSTOMER') {
    await ensureCustomerProfile(user._id);
  }
  const tokens = createAuthTokens(user._id);

  user.setRefreshToken(tokens.refreshToken);
  await user.save();

  res.status(201).json(
    new ApiResponse(201, { user: serializePublicUser(user), ...tokens }, 'Registration successful')
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, vendorCategories } = req.validated.body;
  const user = await User.findOne({ email }).select('+passwordHash +refreshToken');
  const passwordMatches = user && await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.isSuspended) {
    throw new ApiError(403, 'This account has been suspended by an administrator');
  }

  if (user.role === 'VENDOR' && Array.isArray(vendorCategories) && vendorCategories.length > 0) {
    user.vendorCategories = vendorCategories;
  }

  const issuedTokens = createAuthTokens(user._id);
  user.setRefreshToken(issuedTokens.refreshToken);
  await user.save();

  if (user.role === 'CUSTOMER') {
    await ensureCustomerProfile(user._id, user.favorites || []);
  } else if (user.role === 'ADMIN') {
    await ensureAdminProfile(user._id, { touchLogin: true });
  }

  res.status(200).json(
    new ApiResponse(200, { user: serializePublicUser(user), ...issuedTokens }, 'Login successful')
  );
});

export const logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $unset: { refreshToken: 1 } });
  res.status(200).json(new ApiResponse(200, null, 'Logout successful'));
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.validated.body;
  let payload;

  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(payload.sub).select('+refreshToken');
  if (!user || !user.hasRefreshToken(refreshToken)) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }
  if (user.isSuspended) {
    throw new ApiError(403, 'This account has been suspended by an administrator');
  }

  const tokens = createAuthTokens(user._id);
  user.setRefreshToken(tokens.refreshToken);
  await user.save();

  res.status(200).json(
    new ApiResponse(200, { user: serializePublicUser(user), ...tokens }, 'Token refreshed')
  );
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json(
    new ApiResponse(200, serializePublicUser(req.user), 'Current user retrieved')
  );
});

export const updateCurrentUser = asyncHandler(async (req, res) => {
  const updates = req.validated.body;
  const setFields = {};
  const unsetFields = {};

  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === '') {
      unsetFields[key] = 1;
    } else {
      setFields[key] = value;
    }
  }

  const updateQuery = {};
  if (Object.keys(setFields).length) updateQuery.$set = setFields;
  if (Object.keys(unsetFields).length) updateQuery.$unset = unsetFields;

  const user = await User.findByIdAndUpdate(req.user._id, updateQuery, {
    new: true,
    runValidators: true
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.status(200).json(
    new ApiResponse(200, serializePublicUser(user), 'Profile updated')
  );
});
