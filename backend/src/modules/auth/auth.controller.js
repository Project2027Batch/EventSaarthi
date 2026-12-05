import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './user.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

function createTokens(userId) {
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

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isVerified: user.isVerified
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.validated.body;
  const passwordHash = await bcrypt.hash(
    password,
    Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10)
  );
  const user = await User.create({ name, email, phone, passwordHash, role });
  const tokens = createTokens(user._id);

  user.setRefreshToken(tokens.refreshToken);
  await user.save();

  res.status(201).json(
    new ApiResponse(201, { user: publicUser(user), ...tokens }, 'Registration successful')
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const user = await User.findOne({ email }).select('+passwordHash +refreshToken');
  const passwordMatches = user && await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const tokens = createTokens(user._id);
  user.setRefreshToken(tokens.refreshToken);
  await user.save();

  res.status(200).json(
    new ApiResponse(200, { user: publicUser(user), ...tokens }, 'Login successful')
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

  const tokens = createTokens(user._id);
  user.setRefreshToken(tokens.refreshToken);
  await user.save();

  res.status(200).json(
    new ApiResponse(200, { user: publicUser(user), ...tokens }, 'Token refreshed')
  );
});
