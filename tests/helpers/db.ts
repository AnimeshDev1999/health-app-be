import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../../src/config/db';

let mongoServer: MongoMemoryServer | null = null;

/** Starts an in-memory MongoDB and points Mongoose at it. */
export async function connectMemoryDB(): Promise<void> {
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
}

/** Wipes all collections between tests for isolation. */
export async function clearDatabase(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    // eslint-disable-next-line no-await-in-loop
    await collections[key].deleteMany({});
  }
}

export async function disconnectMemoryDB(): Promise<void> {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}
