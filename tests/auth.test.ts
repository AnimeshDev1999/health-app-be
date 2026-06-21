import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { connectMemoryDB, clearDatabase, disconnectMemoryDB } from './helpers/db';
import { User } from '../src/models/User';

const app = createApp();

beforeAll(connectMemoryDB);
afterAll(disconnectMemoryDB);
beforeEach(clearDatabase);

function refreshCookie(headers: Record<string, unknown>): string {
  const cookies = headers['set-cookie'] as string[] | undefined;
  const cookie = cookies?.find((c) => c.startsWith('healthtrack_refresh='));
  if (!cookie) throw new Error('refresh cookie not set');
  return cookie;
}

describe('POST /api/auth/register', () => {
  it('creates a user, returns an access token, and sets the refresh cookie', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@test.io', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe('ada@test.io');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(refreshCookie(res.headers)).toBeTruthy();

    const dbUser = await User.findOne({ email: 'ada@test.io' }).select('+passwordHash');
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe('secret123');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@test.io', password: 'secret123' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada 2', email: 'ada@test.io', password: 'secret123' });

    expect(res.status).toBe(409);
  });

  it('rejects an invalid payload with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in a registered user and returns an access token', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@test.io', password: 'secret123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@test.io', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it('rejects the wrong password with 401', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@test.io', password: 'secret123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@test.io', password: 'wrong-password' });

    expect(res.status).toBe(401);
  });
});

describe('refresh flow + protected routes', () => {
  it('rotates the refresh cookie and issues a new access token', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@test.io', password: 'secret123' });
    const cookie = refreshCookie(reg.headers);
    const accessToken = reg.body.data.accessToken as string;

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${accessToken}`);
    expect(me.status).toBe(200);

    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', [cookie]);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.accessToken).toBeTruthy();

    // The old cookie is now single-use and should be rejected.
    const replay = await request(app).post('/api/auth/refresh').set('Cookie', [cookie]);
    expect(replay.status).toBe(401);
  });

  it('blocks protected routes without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
