import { type Response } from 'express';

/** Consistent success envelope: { success: true, message?, data? } */
export function ok<T>(res: Response, status = 200, data?: T, message?: string): Response {
  const body: Record<string, unknown> = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
}
