import { z } from 'zod';

export const registerBody = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

// Mobile clients send the refresh token in the body; browsers send it via cookie.
export const refreshBody = z
  .object({
    refreshToken: z.string().optional(),
  })
  .optional();
