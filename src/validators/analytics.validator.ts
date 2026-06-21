import { z } from 'zod';

export const analyticsQuery = z
  .object({
    range: z.coerce.number().int().min(1).max(365).optional(),
    metrics: z.string().optional(), // comma-separated, e.g. "weightKg,waistCm"
  })
  .optional();
