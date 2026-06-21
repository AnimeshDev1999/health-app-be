import { type Request, type Response } from 'express';
import { Habit } from '../models/Habit';
import { ok } from '../utils/send';
import { ApiError } from '../utils/ApiError';
import { startOfDay, endOfDay, startOfWeek, endOfWeek } from '../utils/date';

export const listHabits = async (req: Request, res: Response): Promise<Response> => {
  const filter = (req.query?.filter as string | undefined) ?? 'all';
  const status = req.query?.status as string | undefined;
  const pivot = req.query?.date ? new Date(`${req.query.date}T00:00:00`) : new Date();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query: Record<string, any> = { user: req.user!.id };

  if (filter === 'daily') {
    query.date = { $gte: startOfDay(pivot), $lte: endOfDay(pivot) };
  } else if (filter === 'weekly') {
    query.date = { $gte: startOfWeek(pivot), $lte: endOfWeek(pivot) };
  }
  if (status) query.status = status;

  const habits = await Habit.find(query).sort({ date: -1, createdAt: -1 });
  return ok(res, 200, { habits });
};

export const createHabit = async (req: Request, res: Response): Promise<Response> => {
  const { name, category, startTime, endTime, status, notes, date } = req.body;
  const habit = await Habit.create({
    user: req.user!.id,
    name,
    category: category ?? 'Custom',
    startTime: startTime ?? null,
    endTime: endTime ?? null,
    status: status ?? 'Pending',
    notes: notes ?? '',
    date: startOfDay(date ? new Date(date) : new Date()),
  });
  return ok(res, 201, { habit: habit.toJSON() }, 'Habit created.');
};

export const updateHabit = async (req: Request, res: Response): Promise<Response> => {
  const habit = await Habit.findOne({ _id: req.params.id, user: req.user!.id });
  if (!habit) throw ApiError.notFound('Habit not found.');

  const { name, category, startTime, endTime, status, notes, date } = req.body;
  if (name !== undefined) habit.name = name;
  if (category !== undefined) habit.category = category;
  if (startTime !== undefined) habit.startTime = startTime;
  if (endTime !== undefined) habit.endTime = endTime;
  if (status !== undefined) habit.status = status;
  if (notes !== undefined) habit.notes = notes;
  if (date !== undefined) habit.date = startOfDay(new Date(date));

  await habit.save();
  return ok(res, 200, { habit: habit.toJSON() }, 'Habit updated.');
};

/** One-click complete from the list view. */
export const completeHabit = async (req: Request, res: Response): Promise<Response> => {
  const habit = await Habit.findOneAndUpdate(
    { _id: req.params.id, user: req.user!.id },
    { status: 'Completed' },
    { new: true },
  );
  if (!habit) throw ApiError.notFound('Habit not found.');
  return ok(res, 200, { habit: habit.toJSON() }, 'Habit marked complete.');
};

export const deleteHabit = async (req: Request, res: Response): Promise<Response> => {
  const result = await Habit.deleteOne({ _id: req.params.id, user: req.user!.id });
  if (result.deletedCount === 0) throw ApiError.notFound('Habit not found.');
  return ok(res, 200, undefined, 'Habit deleted.');
};
