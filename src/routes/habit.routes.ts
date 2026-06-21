import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';
import { idParam } from '../validators/common.validator';
import { createHabitBody, updateHabitBody, listHabitsQuery } from '../validators/habit.validator';
import * as habitController from '../controllers/habit.controller';

const router = Router();

router.get('/', requireAuth, validate({ query: listHabitsQuery }), asyncHandler(habitController.listHabits));
router.post('/', requireAuth, validate({ body: createHabitBody }), asyncHandler(habitController.createHabit));
router.put('/:id', requireAuth, validate({ params: idParam, body: updateHabitBody }), asyncHandler(habitController.updateHabit));
router.patch('/:id/complete', requireAuth, validate({ params: idParam }), asyncHandler(habitController.completeHabit));
router.delete('/:id', requireAuth, validate({ params: idParam }), asyncHandler(habitController.deleteHabit));

export default router;
