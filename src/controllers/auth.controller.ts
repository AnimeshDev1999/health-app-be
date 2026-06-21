import { type Request, type Response } from 'express';
import { User, type IUser } from '../models/User';
import { hashPassword, comparePassword } from '../utils/password';
import { ApiError } from '../utils/ApiError';
import { ok } from '../utils/send';
import {
  signAccessToken,
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  refreshCookieName,
  refreshCookieOptions,
  toAuthUser,
} from '../services/token.service';

/** Issues an access token + sets the rotating refresh cookie, returning the user. */
async function issueAndSend(
  res: Response,
  user: IUser,
  status: number,
  message: string,
): Promise<Response> {
  const authUser = toAuthUser(user);
  const accessToken = signAccessToken({
    sub: authUser.id,
    email: authUser.email,
    name: authUser.name,
  });
  const { token: refreshToken, maxAgeMs } = await issueRefreshToken(authUser.id);
  res.cookie(refreshCookieName, refreshToken, refreshCookieOptions(maxAgeMs));
  // refreshToken is also returned in the body so non-browser clients (e.g. the
  // React Native app, which stores it in SecureStore instead of a cookie) can use it.
  return ok(res, status, { user: user.toJSON(), accessToken, refreshToken }, message);
}

export const register = async (req: Request, res: Response): Promise<Response> => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with that email already exists.');

  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash });
  return issueAndSend(res, user, 201, 'Account created.');
};

export const login = async (req: Request, res: Response): Promise<Response> => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw ApiError.unauthorized('Invalid email or password.');

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) throw ApiError.unauthorized('Invalid email or password.');

  return issueAndSend(res, user, 200, 'Logged in.');
};

export const refresh = async (req: Request, res: Response): Promise<Response> => {
  const token = req.cookies?.[refreshCookieName] ?? req.body?.refreshToken;
  if (!token) throw ApiError.unauthorized('Missing refresh token.');

  const rotated = await rotateRefreshToken(token);
  if (!rotated) throw ApiError.unauthorized('Invalid or expired refresh token. Please log in again.');

  const user = await User.findById(rotated.userId);
  if (!user) throw ApiError.unauthorized('User no longer exists.');

  const authUser = toAuthUser(user);
  const accessToken = signAccessToken({
    sub: authUser.id,
    email: authUser.email,
    name: authUser.name,
  });
  res.cookie(refreshCookieName, rotated.token, refreshCookieOptions(rotated.maxAgeMs));
  return ok(res, 200, { user: user.toJSON(), accessToken, refreshToken: rotated.token }, 'Token refreshed.');
};

export const logout = async (req: Request, res: Response): Promise<Response> => {
  const token = req.cookies?.[refreshCookieName] ?? req.body?.refreshToken;
  if (token) await revokeRefreshToken(token);
  res.clearCookie(refreshCookieName, { path: '/api/auth' });
  return ok(res, 200, undefined, 'Logged out.');
};

export const me = async (req: Request, res: Response): Promise<Response> => {
  const user = await User.findById(req.user!.id);
  if (!user) throw ApiError.notFound('User not found.');
  return ok(res, 200, { user: user.toJSON() });
};
