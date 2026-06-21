// Must run before any module that reads process.env (src/config/env.ts) is imported.
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
// Overridden at runtime by the in-memory MongoDB server.
process.env.MONGO_URI = 'mongodb://localhost:27017/healthtrack-test';
process.env.CLIENT_URL = 'http://localhost:5173';
