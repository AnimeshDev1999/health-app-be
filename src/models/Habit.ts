import { Schema, model, type Document, type Types } from 'mongoose';

export const HABIT_CATEGORIES = [
  'Exercise',
  'Diet',
  'Sleep',
  'Study',
  'Meditation',
  'Custom',
] as const;
export type HabitCategory = (typeof HABIT_CATEGORIES)[number];

export const HABIT_STATUSES = ['Pending', 'In Progress', 'Completed'] as const;
export type HabitStatus = (typeof HABIT_STATUSES)[number];

export interface IHabit extends Document {
  user: Types.ObjectId;
  name: string;
  category: HabitCategory;
  startTime?: string; // "HH:mm"
  endTime?: string; // "HH:mm"
  status: HabitStatus;
  notes?: string;
  date: Date; // normalized to the start of the day the habit belongs to
  createdAt: Date;
  updatedAt: Date;
}

const habitSchema = new Schema<IHabit>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    category: { type: String, enum: HABIT_CATEGORIES, default: 'Custom' },
    startTime: { type: String, default: null },
    endTime: { type: String, default: null },
    status: { type: String, enum: HABIT_STATUSES, default: 'Pending' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    date: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

// Supports efficient "list my habits for this range" queries.
habitSchema.index({ user: 1, date: -1 });

habitSchema.set('toJSON', {
  versionKey: false,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.user;
    return ret;
  },
});

export const Habit = model<IHabit>('Habit', habitSchema);
