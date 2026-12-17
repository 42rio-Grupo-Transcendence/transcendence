import { describe, expect, it } from 'vitest';
import { canDeleteAccount, validateAccount } from '@/lib/settings-rules';

describe('Exclusão de conta — Q19', () => {
  it('bloqueia a exclusão enquanto a pessoa for dona de um clube ativo', () => {
    expect(
      canDeleteAccount({ ownsActiveClub: true, password: 'qualquer-senha' }),
    ).toBe(false);
  });

  it('bloqueia a exclusão sem senha mesmo quando não há clubes ativos', () => {
    expect(canDeleteAccount({ ownsActiveClub: false, password: '   ' })).toBe(
      false,
    );
  });

  it('libera a exclusão sem clubes ativos e com senha preenchida', () => {
    expect(
      canDeleteAccount({ ownsActiveClub: false, password: 'qualquer-senha' }),
    ).toBe(true);
  });
});

describe('Alteração de conta', () => {
  it('exige um e-mail válido', () => {
    expect(validateAccount('ana', '', '')).toEqual({
      email: 'Informe um e-mail válido.',
    });
  });

  it('exige a senha atual e ao menos 12 caracteres ao trocar a senha', () => {
    expect(validateAccount('ana@exemplo.com', '', '123')).toEqual({
      currentPassword: 'Informe sua senha atual para alterar a senha.',
      newPassword: 'A nova senha deve ter pelo menos 12 caracteres.',
    });
  });
});
