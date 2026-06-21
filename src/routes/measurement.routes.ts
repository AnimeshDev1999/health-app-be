import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';
import { idParam } from '../validators/common.validator';
import { createMeasurementBody, listMeasurementsQuery } from '../validators/measurement.validator';
import * as measurementController from '../controllers/measurement.controller';

const router = Router();

router.get('/', requireAuth, validate({ query: listMeasurementsQuery }), asyncHandler(measurementController.listMeasurements));
router.post('/', requireAuth, validate({ body: createMeasurementBody }), asyncHandler(measurementController.createMeasurement));
router.delete('/:id', requireAuth, validate({ params: idParam }), asyncHandler(measurementController.deleteMeasurement));

export default router;
