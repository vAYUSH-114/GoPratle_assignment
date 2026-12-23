import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './apiError.js';

export const AUTH_COOKIE_NAME = 'gpmeet_token';

const parseDurationToMs = (duration) => {
  if (typeof duration === 'number') return duration;
  const match = String(duration).trim().match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return amount * multipliers[match[2]];
};

export const signAuthToken = (userId) => {
  if (!env.jwtSecret) {
    throw new ApiError(
      500,
      'Authentication is not configured on the server (missing JWT_SECRET).',
      'AUTH_NOT_CONFIGURED'
    );
  }
  return jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

export const verifyAuthToken = (token) => {
  if (!env.jwtSecret) {
    throw new ApiError(
      500,
      'Authentication is not configured on the server (missing JWT_SECRET).',
      'AUTH_NOT_CONFIGURED'
    );
  }
  return jwt.verify(token, env.jwtSecret);
};

export const getCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  maxAge: parseDurationToMs(env.jwtExpiresIn),
  path: '/',
});

export const setAuthCookie = (res, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
};

export const clearAuthCookie = (res) => {
  const { maxAge, ...options } = getCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, options);
};
