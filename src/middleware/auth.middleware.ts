import { type Request, type Response, type NextFunction } from 'express';
import { verifyAccessToken } from '../services/token.service';
import { ApiError } from '../utils/ApiError';

/** Verifies the `Authorization: Bearer <accessToken>` header and attaches the
 *  decoded user to req.user. Rejects with 401 on any failure. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(ApiError.unauthorized('Authentication required. Provide a valid access token.'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired access token.'));
  }
}
