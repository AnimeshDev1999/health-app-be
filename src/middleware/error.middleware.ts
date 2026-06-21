import { type Request, type Response, type NextFunction } from 'express';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError';
import { isProd } from '../config/env';

/** Centralized error handler. Normalizes Zod/Mongoose errors into the API envelope. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res
      .status(400)
      .json({ success: false, message: 'Validation failed', errors: err.flatten().fieldErrors });
    return;
  }

  if (err instanceof mongoose.mongo.MongoServerError && err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    res
      .status(409)
      .json({ success: false, message: `A record with that ${field} already exists.` });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    const reason = err.reason instanceof Error ? err.reason.message : 'invalid value';
    res.status(400).json({ success: false, message: `Invalid ${err.path}: ${reason}` });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
    return;
  }

  // Unknown / programmer error
  // eslint-disable-next-line no-console
  console.error('💥 Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: isProd ? 'Internal server error' : err instanceof Error ? err.message : 'Internal server error',
  });
}
