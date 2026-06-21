import { type Request, type Response } from 'express';
import { ok } from '../utils/send';
import { getHabitAnalytics, getMeasurementAnalytics } from '../services/analytics.service';
import { getSuggestions } from '../services/suggestion.service';

export const habitAnalytics = async (req: Request, res: Response): Promise<Response> => {
  const range = Number(req.query?.range) || 7;
  const data = await getHabitAnalytics(req.user!.id, range);
  return ok(res, 200, data);
};

export const measurementAnalytics = async (req: Request, res: Response): Promise<Response> => {
  const range = Number(req.query?.range) || 30;
  const metrics = String(req.query?.metrics ?? 'weightKg')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const data = await getMeasurementAnalytics(req.user!.id, range, metrics);
  return ok(res, 200, data);
};

export const suggestions = async (req: Request, res: Response): Promise<Response> => {
  const data = await getSuggestions(req.user!.id);
  return ok(res, 200, { suggestions: data });
};
