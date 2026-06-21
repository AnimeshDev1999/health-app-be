import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env';
import { RefreshToken } from '../models/RefreshToken';
import type { AccessTokenPayload, AuthUser } from '../types';

/** ─── Access tokens ────────────────────────────────────────────
 *  Short-lived, stateless JWTs. Verified only by signature. */

export function signAccessToken(payload: AccessTokenPayload): string {
  // expiresIn as a number (seconds) sidesteps @types/jsonwebtoken's `ms` StringValue typing.
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: Math.round(expiryToMs(env.ACCESS_TOKEN_EXPIRY) / 1000),
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

/** ─── Refresh tokens ───────────────────────────────────────────
 *  Long-lived, opaque random strings. Only the SHA-256 hash is stored, so a DB
 *  leak does not expose usable tokens. Stored rows enable rotation + revocation. */

export const refreshCookieName = 'healthtrack_refresh';

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/** Parses expiry strings like "15m", "7d", "2h", "30s", or a raw ms number. */
function expiryToMs(expiry: string): number {
  const match = /^(\d+)([smhd])?$/.exec(expiry.trim());
  if (!match) throw new Error(`Invalid expiry format: ${expiry}`);
  const value = Number(match[1]);
  switch (match[2]) {
    case 's':
      return value * 1000;
    case 'm':
      return value * 60_000;
    case 'h':
      return value * 3_600_000;
    case 'd':
      return value * 86_400_000;
    default:
      return value; // raw milliseconds
  }
}

export interface IssuedRefresh {
  token: string;
  expiresAt: Date;
  maxAgeMs: number;
}

export async function issueRefreshToken(userId: string): Promise<IssuedRefresh> {
  const token = crypto.randomBytes(48).toString('base64url');
  const maxAgeMs = expiryToMs(env.REFRESH_TOKEN_EXPIRY);
  const expiresAt = new Date(Date.now() + maxAgeMs);
  await RefreshToken.create({ tokenHash: sha256(token), user: userId, expiresAt });
  return { token, expiresAt, maxAgeMs };
}

/** Validates the presented refresh token, deletes it (single-use), and issues a
 *  fresh one. Returns null if the token is unknown or already expired. */
export async function rotateRefreshToken(
  oldToken: string,
): Promise<{ userId: string } & IssuedRefresh | null> {
  const record = await RefreshToken.findOneAndDelete({ tokenHash: sha256(oldToken) });
  if (!record) return null;
  if (record.expiresAt.getTime() < Date.now()) return null;

  const issued = await issueRefreshToken(record.user.toString());
  return { userId: record.user.toString(), ...issued };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await RefreshToken.deleteOne({ tokenHash: sha256(token) });
}

/** Cookie options for the refresh token. Scoped to /api/auth so browsers only send
 *  it to the auth endpoints. */
export function refreshCookieOptions(maxAgeMs: number) {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE as 'strict' | 'lax' | 'none',
    path: '/api/auth',
    maxAge: maxAgeMs,
  } as const;
}

export function toAuthUser(user: {
  _id: { toString(): string } | string;
  email: string;
  name: string;
}): AuthUser {
  return {
    id: typeof user._id === 'string' ? user._id : user._id.toString(),
    email: user.email,
    name: user.name,
  };
}
