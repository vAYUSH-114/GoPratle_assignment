import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../utils/token.js';
import { validateLoginInput, validateRegisterInput } from '../utils/validators.js';

const SALT_ROUNDS = 10;

export const register = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateRegisterInput(req.body || {});
  if (!isValid) {
    throw new ApiError(400, 'Please fix the validation errors.', 'VALIDATION_ERROR', errors);
  }

  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash,
  });

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  return sendSuccess(res, 201, 'Account created successfully.', {
    user: user.toSafeJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateLoginInput(req.body || {});
  if (!isValid) {
    throw new ApiError(400, 'Please enter a valid email and password.', 'VALIDATION_ERROR', errors);
  }

  const user = await User.findOne({ email: data.email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  return sendSuccess(res, 200, 'Logged in successfully.', {
    user: user.toSafeJSON(),
  });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, 200, 'Logged out successfully.');
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Authenticated user retrieved.', {
    user: req.user.toSafeJSON(),
  });
});
