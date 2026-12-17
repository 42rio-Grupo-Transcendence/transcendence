import { describe, expect, it } from 'vitest';
import { recoveryEmailSchema, resetPasswordSchema } from '@/lib/recovery-rules';

describe('Recuperação de senha', () => {
  it('requires a valid email without revealing account existence', () => {
    expect(recoveryEmailSchema.safeParse('inválido').success).toBe(false);
    expect(recoveryEmailSchema.safeParse('').success).toBe(false);
    expect(recoveryEmailSchema.safeParse(' ana@exemplo.com ').success).toBe(
      true,
    );
    expect(recoveryEmailSchema.safeParse('nova@exemplo.com').success).toBe(
      true,
    );
  });
  it('requires at least twelve characters with letters and numbers', () => {
    for (const password of ['abc1234', 'abcdefghijkl', '123456789012']) {
      expect(
        resetPasswordSchema.safeParse({ password, confirmation: password })
          .success,
      ).toBe(false);
    }
    expect(
      resetPasswordSchema.safeParse({
        password: 'abcd12345678',
        confirmation: 'abcd12345678',
      }).success,
    ).toBe(true);
  });
  it('rejects mismatched confirmation', () => {
    const result = resetPasswordSchema.safeParse({
      password: 'abcd12345678',
      confirmation: 'abcd1235',
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['confirmation'],
          message: 'As senhas não coincidem.',
        }),
      );
  });
});
