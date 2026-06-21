import { z } from 'zod';

export const updateProfileBody = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    age: z.number().int().min(0).max(150).optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    heightCm: z.number().min(0).max(300).optional(),
    weightKg: z.number().min(0).max(1000).optional(),
    avatarUrl: z.string().url().optional(),
  })
  .strict();
