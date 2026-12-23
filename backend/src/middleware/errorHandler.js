import { ApiError } from '../utils/apiError.js';
import { sendError } from '../utils/apiResponse.js';

export const notFoundHandler = (req, res) => {
  return sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND');
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.message, err.code, err.details);
  }

  // Mongoose duplicate key error
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(res, 409, `An account or record with this ${field} already exists.`, 'DUPLICATE_KEY');
  }

  // Mongoose validation error
  if (err?.name === 'ValidationError') {
    const details = {};
    for (const [key, value] of Object.entries(err.errors || {})) {
      details[key] = value.message;
    }
    return sendError(res, 400, 'Validation failed.', 'VALIDATION_ERROR', details);
  }

  // Mongoose invalid ObjectId
  if (err?.name === 'CastError') {
    return sendError(res, 400, 'Invalid identifier provided.', 'INVALID_ID');
  }

  // CORS error
  if (err?.message === 'Not allowed by CORS') {
    return sendError(res, 403, 'Request origin is not allowed by CORS policy.', 'CORS_FORBIDDEN');
  }

  console.error('Unhandled server error:', err);

  const isDev = process.env.NODE_ENV !== 'production';
  return sendError(
    res,
    500,
    isDev ? err.message || 'Internal server error.' : 'Something went wrong. Please try again.',
    'INTERNAL_SERVER_ERROR'
  );
};
