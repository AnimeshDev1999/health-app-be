import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { connectMemoryDB, clearDatabase, disconnectMemoryDB } from './helpers/db';
import { Habit } from '../src/models/Habit';
import { User } from '../src/models/User';
import { hashPassword } from '../src/utils/password';
import { signAccessToken } from '../src/services/token.service';

const app = createApp();
let token = '';
let userId = '';

beforeAll(connectMemoryDB);
afterAll(disconnectMemoryDB);

beforeEach(async () => {
  await clearDatabase();
  const user = await User.create({
    name: 'Ada',
    email: 'ada@test.io',
    passwordHash: await hashPassword('secret123'),
  });
  userId = user.id;
  token = signAccessToken({ sub: userId, email: user.email, name: user.name });
});

const auth = () => ({ Authorization: `Bearer ${token}` });

describe('Habits CRUD', () => {
  it('creates, lists, completes, and deletes a habit', async () => {
    const created = await request(app)
      .post('/api/habits')
      .set(auth())
      .send({ name: 'Morning run', category: 'Exercise' });
    expect(created.status).toBe(201);
    const id = created.body.data.habit.id;

    const list = await request(app).get('/api/habits').set(auth());
    expect(list.status).toBe(200);
    expect(list.body.data.habits).toHaveLength(1);

    const complete = await request(app).patch(`/api/habits/${id}/complete`).set(auth());
    expect(complete.status).toBe(200);
    expect(complete.body.data.habit.status).toBe('Completed');

    const del = await request(app).delete(`/api/habits/${id}`).set(auth());
    expect(del.status).toBe(200);

    const after = await request(app).get('/api/habits').set(auth());
    expect(after.body.data.habits).toHaveLength(0);
  });

  it('filters by the daily window', async () => {
    await Habit.create({
      user: userId,
      name: 'Today',
      category: 'Exercise',
      status: 'Pending',
      date: new Date(),
    });
    const old = new Date();
    old.setDate(old.getDate() - 5);
    await Habit.create({
      user: userId,
      name: 'Old',
      category: 'Study',
      status: 'Pending',
      date: old,
    });

    const res = await request(app).get('/api/habits?filter=daily').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.data.habits).toHaveLength(1);
    expect(res.body.data.habits[0].name).toBe('Today');
  });

  it('scopes habits to the authenticated user', async () => {
    const other = await User.create({
      name: 'Other',
      email: 'other@test.io',
      passwordHash: 'irrelevant',
    });
    await Habit.create({
      user: other.id,
      name: 'Not mine',
      category: 'Exercise',
      status: 'Pending',
      date: new Date(),
    });

    const list = await request(app).get('/api/habits').set(auth());
    expect(list.body.data.habits).toHaveLength(0);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).post('/api/habits').send({ name: 'x' });
    expect(res.status).toBe(401);
  });
});
