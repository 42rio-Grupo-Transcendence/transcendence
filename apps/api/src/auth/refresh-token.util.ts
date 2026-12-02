import { createHash, randomBytes } from 'node:crypto';

export function generateRefreshToken(sessionId: string): string {
  const secret = randomBytes(32).toString('hex');

  return `${sessionId}.${secret}`;
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
