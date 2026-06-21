import { z } from 'zod';
import { HABIT_CATEGORIES, HABIT_STATUSES } from '../models/Habit';

const timeRegex = /^\d{2}:\d{2}$/;

const categoryEnum = z.enum(HABIT_CATEGORIES as unknown as [string, ...string[]]);
const statusEnum = z.enum(HABIT_STATUSES as unknown as [string, ...string[]]);

export const createHabitBody = z
  .object({
    name: z.string().trim().min(1).max(120),
    category: categoryEnum.optional(),
    startTime: z.string().regex(timeRegex, 'Use HH:mm').optional(),
    endTime: z.string().regex(timeRegex, 'Use HH:mm').optional(),
    status: statusEnum.optional(),
    notes: z.string().trim().max(1000).optional(),
    date: z.string().datetime().optional(),
  })
  .strict();

export const updateHabitBody = createHabitBody.partial();

export const listHabitsQuery = z
  .object({
    filter: z.enum(['daily', 'weekly', 'all']).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').optional(),
    status: statusEnum.optional(),
  })
  .optional();
