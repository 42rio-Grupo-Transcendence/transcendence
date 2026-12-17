import { describe, expect, it } from 'vitest';
import {
  validateEmailFormat,
  validatePassword,
  validateUsername,
} from '@/lib/register-rules';

describe('register rules', () => {
  it('requires usernames between 3 and 30 characters', () => {
    expect(validateUsername('ab')).toBeDefined();
    expect(validateUsername('abc')).toBeUndefined();
    expect(validateUsername('a'.repeat(30))).toBeUndefined();
    expect(validateUsername('a'.repeat(31))).toBeDefined();
  });
  it('accepts only letters, numbers and underscore in usernames', () => {
    expect(validateUsername('ana_leitora1')).toBeUndefined();
    expect(validateUsername('ana leitora')).toBeDefined();
    expect(validateUsername('ana-leitora')).toBeDefined();
  });
  it('requires 12+ character passwords with letters and numbers', () => {
    expect(validatePassword('abcdefghijkl')).toBeDefined();
    expect(validatePassword('123456789012')).toBeDefined();
    expect(validatePassword('abcd123456')).toBeDefined();
    expect(validatePassword('abcd12345678')).toBeUndefined();
  });
  it('validates e-mail format', () => {
    expect(validateEmailFormat('')).toBeDefined();
    expect(validateEmailFormat('ana@exemplo')).toBeDefined();
    expect(validateEmailFormat('ana@exemplo.com')).toBeUndefined();
  });
});
