import 'express';

/** The user shape attached to `req.user` after access-token verification. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

/** Payload encoded into the short-lived access JWT. */
export interface AccessTokenPayload {
  sub: string;
  email: string;
  name: string;
}

// Augment Express's Request with the authenticated user.
declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}
