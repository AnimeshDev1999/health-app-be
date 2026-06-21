import { type Request, type Response } from 'express';
import { Measurement } from '../models/Measurement';
import { ok } from '../utils/send';
import { ApiError } from '../utils/ApiError';

export const listMeasurements = async (req: Request, res: Response): Promise<Response> => {
  const limit = Number(req.query?.limit) || 100;
  const measurements = await Measurement.find({ user: req.user!.id })
    .sort({ date: -1 })
    .limit(limit);
  return ok(res, 200, { measurements });
};

export const createMeasurement = async (req: Request, res: Response): Promise<Response> => {
  const { date, ...rest } = req.body;
  const measurement = await Measurement.create({
    user: req.user!.id,
    date: date ? new Date(date) : new Date(),
    ...rest,
  });
  return ok(res, 201, { measurement: measurement.toJSON() }, 'Measurement logged.');
};

export const deleteMeasurement = async (req: Request, res: Response): Promise<Response> => {
  const result = await Measurement.deleteOne({ _id: req.params.id, user: req.user!.id });
  if (result.deletedCount === 0) throw ApiError.notFound('Measurement not found.');
  return ok(res, 200, undefined, 'Measurement deleted.');
};
