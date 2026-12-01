import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { roleSchema, type PublicUser } from '@app/shared';
import { z } from 'zod';

const envSecret = process.env.JWT_SECRET;
if (!envSecret) {
  throw new Error('JWT_SECRET is not set');
}

const secret: string = envSecret;

const SESSION_DAYS = 7;
export const AUTH_COOKIE = 'token';

export type AuthUser = Pick<PublicUser, 'id' | 'role'>;

export function signToken(user: AuthUser): string {
  return jwt.sign({ role: user.role }, secret, {
    subject: user.id,
    expiresIn: `${SESSION_DAYS}d`,
  });
}

const cookieOptions = {
  httpOnly: true, // page JavaScript can't read it
  sameSite: 'lax', // not sent on requests started by other sites (CSRF protection)
  secure: process.env.NODE_ENV === 'production', // HTTPS only, in production
} as const;

export function setAuthCookie(res: Response, user: AuthUser): void {
  res.cookie(AUTH_COOKIE, signToken(user), {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000, // the browser deletes it after 7 days (in ms)
  });
}

const tokenPayloadSchema = z.object({
  sub: z.string(),
  role: roleSchema,
});

export function verifyToken(token: string): AuthUser | null {
  try {
    const payload = tokenPayloadSchema.parse(
      jwt.verify(token, secret, {
        algorithms: ['HS256'],
      }),
    );
    return { id: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
}
