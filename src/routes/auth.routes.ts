import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';
import { registerBody, loginBody, refreshBody } from '../validators/auth.validator';
import * as authController from '../controllers/auth.controller';

const router = Router();

router.post('/register', validate({ body: registerBody }), asyncHandler(authController.register));
router.post('/login', validate({ body: loginBody }), asyncHandler(authController.login));
router.post('/refresh', validate({ body: refreshBody }), asyncHandler(authController.refresh));
router.post('/logout', validate({ body: refreshBody }), asyncHandler(authController.logout));
router.get('/me', requireAuth, asyncHandler(authController.me));

export default router;
