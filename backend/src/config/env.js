import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Support comma-separated origins so local and deployed frontends can both be allowed
const parseClientOrigins = (raw) => {
  const value = raw || 'http://localhost:5173,http://localhost:8080';
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProduction,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: parseClientOrigins(process.env.CLIENT_URL),
  cookieSameSite: process.env.COOKIE_SAMESITE || (isProduction ? 'none' : 'lax'),
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : isProduction,
  livekitUrl: (process.env.LIVEKIT_URL || '').trim(),
  livekitApiKey: (process.env.LIVEKIT_API_KEY || '').trim(),
  livekitApiSecret: (process.env.LIVEKIT_API_SECRET || '').trim(),
};

export const isLiveKitConfigured = () =>
  Boolean(env.livekitUrl && env.livekitApiKey && env.livekitApiSecret);

export const validateStartupConfig = () => {
  const warnings = [];
  if (!env.mongoUri) {
    warnings.push('MONGODB_URI is not set. Database-backed endpoints will fail until configured.');
  }
  if (!env.jwtSecret) {
    warnings.push('JWT_SECRET is not set. Authentication endpoints will fail until configured.');
  }
  if (!isLiveKitConfigured()) {
    warnings.push(
      'LiveKit credentials (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET) are incomplete. Video token generation will be unavailable until configured.'
    );
  }
  return warnings;
};
