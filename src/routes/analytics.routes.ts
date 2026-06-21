import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';
import { analyticsQuery } from '../validators/analytics.validator';
import * as analyticsController from '../controllers/analytics.controller';

const router = Router();

router.get('/habits', requireAuth, validate({ query: analyticsQuery }), asyncHandler(analyticsController.habitAnalytics));
router.get('/measurements', requireAuth, validate({ query: analyticsQuery }), asyncHandler(analyticsController.measurementAnalytics));
router.get('/suggestions', requireAuth, asyncHandler(analyticsController.suggestions));

export default router;
