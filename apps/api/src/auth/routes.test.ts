import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../db.js';

const app = createApp();
const credentials = { email: 'test@example.com', password: 'password123' };

// Every test starts with no users
beforeEach(async () => {
  await prisma.user.deleteMany();
});

describe('POST /api/auth/signup', () => {
  it('creates the user, sets the cookie and never returns the hash', async () => {
    const res = await request(app).post('/api/auth/signup').send(credentials);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ user: { email: 'test@example.com', role: 'LEARNER' } });
    expect(res.body).not.toHaveProperty('user.passwordHash');
    expect(res.get('Set-Cookie')?.[0]).toContain('HttpOnly');
  });

  it('limits users to 1 signup per email', async () => {
    const res = await request(app).post('/api/auth/signup').send(credentials);
    expect(res.status).toBe(201);

    const res2 = await request(app).post('/api/auth/signup').send(credentials);
    expect(res2.status).toBe(409);
  });

  it('rejects signup with a short password', async () => {
    const credentials2 = { email: 'email@123.com', password: 'short' };
    const res = await request(app).post('/api/auth/signup').send(credentials2);

    expect(res.status).toBe(400);
  });
});

describe('session flow', () => {
  it('stays logged in until logout', async () => {
    const agent = request.agent(app);

    await agent.post('/api/auth/signup').send(credentials).expect(201);
    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('logs in when the correct password is given', async () => {
    await request(app).post('/api/auth/signup').send(credentials).expect(201);

    const res = await request(app).post('/api/auth/login').send(credentials);
    expect(res.status).toBe(200);

    expect(res.get('Set-Cookie')?.[0]).toContain('HttpOnly');
  });

  it('rejects login when an incorrect password is given', async () => {
    const wrongCredentials = { email: credentials.email, password: 'wrongPass' };

    await request(app).post('/api/auth/signup').send(credentials).expect(201);

    const res = await request(app).post('/api/auth/login').send(wrongCredentials);
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
  });

  it('rejects a /me without a cookie', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
  });
});
