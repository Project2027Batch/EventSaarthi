import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let errors = error.errors || [];

  if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with this value already exists';
    errors = Object.keys(error.keyValue || {});
  } else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    errors = Object.values(error.errors).map((item) => item.message);
  }

  if (statusCode >= 500) {
    console.error(error);
    message = 'Internal server error';
    errors = [];
  }

  res.status(statusCode).json(new ApiResponse(statusCode, null, message, errors, false));
}
