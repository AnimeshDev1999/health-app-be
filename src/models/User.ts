import { Schema, model, type Document } from 'mongoose';

export type Gender = 'male' | 'female' | 'other';

export interface UserProfile {
  age?: number;
  gender?: Gender;
  heightCm?: number;
  weightKg?: number;
  avatarUrl?: string;
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  profile: UserProfile;
  createdAt: Date;
  updatedAt: Date;
}

const profileSchema = new Schema<UserProfile>(
  {
    age: { type: Number, min: 0, max: 150 },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    heightCm: { type: Number, min: 0, max: 300 },
    weightKg: { type: Number, min: 0, max: 1000 },
    avatarUrl: { type: String, trim: true },
  },
  { _id: false },
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // Never returned by default (select: false); fetched explicitly for login.
    passwordHash: { type: String, required: true, select: false },
    profile: { type: profileSchema, default: {} },
  },
  { timestamps: true },
);

userSchema.set('toJSON', {
  versionKey: false,
  // Keep empty subdocuments (e.g. a brand-new user's `profile: {}`) in the JSON.
  // Mongoose's default `minimize: true` drops them, which made `user.profile`
  // arrive as `undefined` on the client and crashed the Profile screen.
  minimize: false,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.passwordHash;
    return ret;
  },
});

export const User = model<IUser>('User', userSchema);
