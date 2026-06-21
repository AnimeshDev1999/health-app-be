import express, { type Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { allowedOrigins, isTest } from './config/env';
import { errorHandler } from './middleware/error.middleware';
import { notFound } from './middleware/notFound.middleware';
import authRoutes from './routes/auth.routes';
import profileRoutes from './routes/profile.routes';
import habitRoutes from './routes/habit.routes';
import measurementRoutes from './routes/measurement.routes';
import analyticsRoutes from './routes/analytics.routes';

/** Builds the Express application. Kept separate from server.ts so tests can
 *  create an app instance without binding a port or connecting to the DB. */
export function createApp(): Application {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Requests with no Origin (mobile, curl, server-to-server) are allowed;
        // browsers must send an allowlisted Origin.
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (!isTest) app.use(morgan('dev'));

  app.get('/health', (_req, res) => res.json({ success: true, status: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/habits', habitRoutes);
  app.use('/api/measurements', measurementRoutes);
  app.use('/api/analytics', analyticsRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp();
