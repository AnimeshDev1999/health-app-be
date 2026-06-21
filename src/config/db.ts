import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '../utils/logger';

/** Connects Mongoose to MongoDB. The URI is overridable so tests can point at an
 *  in-memory server. */
export async function connectDB(uri: string = env.MONGO_URI): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  logger.info('✅ MongoDB connected');
  return conn;
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
