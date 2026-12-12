import { env } from '../config/env.js';

export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.statusCode || 500;
  let message = error.message || 'Internal server error';

  if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid value';
  } else if (error.code === 11000) {
    status = 409;
    message = 'Duplicate record';
  }

  const payload = { success: false, message, errors: error.errors || [] };
  if (status >= 500) payload.errors = [];
  if (env.nodeEnv !== 'production') payload.stack = error.stack;
  console.error(error);
  res.status(status).json(payload);
}
