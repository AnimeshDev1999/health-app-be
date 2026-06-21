import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';
import { updateProfileBody } from '../validators/profile.validator';
import * as profileController from '../controllers/profile.controller';

const router = Router();

router.get('/', requireAuth, asyncHandler(profileController.getProfile));
router.put('/', requireAuth, validate({ body: updateProfileBody }), asyncHandler(profileController.updateProfile));

export default router;
