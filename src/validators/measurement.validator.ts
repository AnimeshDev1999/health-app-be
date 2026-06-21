import { z } from 'zod';

const customField = z.object({
  key: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(60),
  unit: z.string().trim().max(10).default('cm'),
  value: z.number(),
});

export const createMeasurementBody = z
  .object({
    date: z.string().datetime().optional(),
    weightKg: z.number().min(0).max(1000).optional(),
    heightCm: z.number().min(0).max(300).optional(),
    chestCm: z.number().min(0).max(300).optional(),
    bicepsCm: z.number().min(0).max(300).optional(),
    waistCm: z.number().min(0).max(300).optional(),
    customFields: z.array(customField).optional(),
  })
  .strict();

export const listMeasurementsQuery = z
  .object({
    limit: z.coerce.number().int().min(1).max(500).optional(),
  })
  .optional();
