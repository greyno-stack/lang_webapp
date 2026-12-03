import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { requireRole } from './middleware.js';

// Runs requireRole('ADMIN') with a fake request for the given user
function run(user: Request['user']) {
  const req = { user } as unknown as Request;
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const next = vi.fn();
  requireRole('ADMIN')(req, res as unknown as Response, next);
  return { res, next };
}

describe('requireRole', () => {
  it('lets an admin through', () => {
    const { res, next } = run({ id: 'user-1', role: 'ADMIN' });
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('ensures a learner is blocked', () => {
    const { res, next } = run({ id: 'user', role: 'LEARNER' });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('disallows when no user is found', () => {
    const { res, next } = run(undefined);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
