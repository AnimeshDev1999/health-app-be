import { type Request, type Response } from 'express';

/** Catches any unmatched route. */
export function notFound(req: Request, res: Response): void {
  res
    .status(404)
    .json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
