import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { connectMemoryDB, clearDatabase, disconnectMemoryDB } from './helpers/db';

const app = createApp();

beforeAll(connectMemoryDB);
afterAll(disconnectMemoryDB);
beforeEach(clearDatabase);

async function registerAndGetToken(): Promise<string> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ada', email: 'ada@test.io', password: 'secret123' });
  return res.body.data.accessToken as string;
}

describe('GET /api/profile', () => {
  // Regression: Mongoose's default `minimize: true` dropped the empty `profile`
  // subdocument from the JSON, so the client received `user` with no `profile`
  // key and crashed on `user.profile.age`.
  it('always returns the profile object, even when it is empty', async () => {
    const accessToken = await registerAndGetToken();

    const res = await request(app).get('/api/profile').set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.profile).toEqual({});
  });
});
