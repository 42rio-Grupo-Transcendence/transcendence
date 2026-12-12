import { describe, expect, it } from 'vitest';
import { isValidEmail } from '@/lib/login-attempts';

describe('login form rules', () => {
  it('validates e-mail format', () => {
    expect(isValidEmail('voce@exemplo.com')).toBe(true);
    expect(isValidEmail('voce@exemplo')).toBe(false);
  });
});
