import { type Request, type Response } from 'express';
import { User } from '../models/User';
import { ok } from '../utils/send';
import { ApiError } from '../utils/ApiError';

export const getProfile = async (req: Request, res: Response): Promise<Response> => {
  const user = await User.findById(req.user!.id);
  if (!user) throw ApiError.notFound('User not found.');
  return ok(res, 200, { user: user.toJSON() });
};

export const updateProfile = async (req: Request, res: Response): Promise<Response> => {
  const { name, age, gender, heightCm, weightKg, avatarUrl } = req.body;

  const user = await User.findById(req.user!.id);
  if (!user) throw ApiError.notFound('User not found.');

  if (name !== undefined) user.name = name;
  if (age !== undefined) user.profile.age = age;
  if (gender !== undefined) user.profile.gender = gender;
  if (heightCm !== undefined) user.profile.heightCm = heightCm;
  if (weightKg !== undefined) user.profile.weightKg = weightKg;
  if (avatarUrl !== undefined) user.profile.avatarUrl = avatarUrl;

  await user.save();
  return ok(res, 200, { user: user.toJSON() }, 'Profile updated.');
};
