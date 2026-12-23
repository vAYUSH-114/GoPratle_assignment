import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { AUTH_COOKIE_NAME, clearAuthCookie, verifyAuthToken } from '../utils/token.js';

export const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token) {
      throw new ApiError(401, 'Authentication required. Please log in.', 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (err) {
      clearAuthCookie(res);
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(
          401,
          'Your session has expired. Please log in again.',
          'TOKEN_EXPIRED'
        );
      }
      throw new ApiError(401, 'Invalid authentication session. Please log in.', 'INVALID_TOKEN');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      clearAuthCookie(res);
      throw new ApiError(401, 'User account not found. Please log in again.', 'UNAUTHORIZED');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
