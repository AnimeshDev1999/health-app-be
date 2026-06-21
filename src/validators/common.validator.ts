import { z } from 'zod';

/** Route param for a Mongo ObjectId. Mongoose raises a CastError (→ 400) on
 *  malformed values, so we only guard against empties here. */
export const idParam = z.object({
  id: z.string().min(1),
});
