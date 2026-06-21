import { Schema, model, type Document, type Types } from 'mongoose';

export interface CustomField {
  key: string;
  label: string;
  unit: string;
  value: number;
}

export interface IMeasurement extends Document {
  user: Types.ObjectId;
  date: Date;
  weightKg?: number;
  heightCm?: number;
  chestCm?: number;
  bicepsCm?: number;
  waistCm?: number;
  customFields: CustomField[];
  createdAt: Date;
  updatedAt: Date;
}

const customFieldSchema = new Schema<CustomField>(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    unit: { type: String, required: true, default: 'cm' },
    value: { type: Number, required: true },
  },
  { _id: false },
);

const measurementSchema = new Schema<IMeasurement>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: Date, required: true, index: true },
    weightKg: { type: Number, min: 0, max: 1000 },
    heightCm: { type: Number, min: 0, max: 300 },
    chestCm: { type: Number, min: 0, max: 300 },
    bicepsCm: { type: Number, min: 0, max: 300 },
    waistCm: { type: Number, min: 0, max: 300 },
    customFields: { type: [customFieldSchema], default: [] },
  },
  { timestamps: true },
);

measurementSchema.index({ user: 1, date: -1 });

measurementSchema.set('toJSON', {
  versionKey: false,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.user;
    return ret;
  },
});

export const Measurement = model<IMeasurement>('Measurement', measurementSchema);
