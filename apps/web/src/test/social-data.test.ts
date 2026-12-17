import { describe, expect, it } from 'vitest';
import {
  INITIAL_SOCIAL_STATE,
  MAX_AVATAR_SIZE,
  PROFILE_DIRECTORY,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
  validateAvatarFile,
  validateProfile,
} from '@/lib/social-data';

describe('Fluxo social', () => {
  it('aceitar um pedido adiciona a pessoa e atualiza os dois contadores', () => {
    const next = acceptFriendRequest(INITIAL_SOCIAL_STATE, 'caio');
    expect(next.friends.map((friend) => friend.id)).toContain('caio');
    expect(next.friends).toHaveLength(4);
    expect(next.requests).toHaveLength(1);
  });

  it('recusar remove somente o pedido escolhido', () => {
    const next = declineFriendRequest(INITIAL_SOCIAL_STATE, 'caio');
    expect(next.requests.map((request) => request.id)).toEqual(['duda']);
    expect(next.friends).toHaveLength(3);
  });

  it('desfazer amizade remove apenas a pessoa confirmada', () => {
    const next = removeFriend(INITIAL_SOCIAL_STATE, 'ana');
    expect(next.friends.map((friend) => friend.id)).toEqual(['leo', 'bia']);
  });

  it('mantém os perfis dos solicitantes acessíveis depois que a amizade muda', () => {
    const accepted = acceptFriendRequest(INITIAL_SOCIAL_STATE, 'caio');
    const removed = removeFriend(accepted, 'caio');
    expect(removed.friends.map((friend) => friend.id)).not.toContain('caio');
    expect(
      PROFILE_DIRECTORY.find((person) => person.id === 'caio')?.fullName,
    ).toBe('Caio Mendes');
    expect(
      PROFILE_DIRECTORY.find((person) => person.id === 'duda')?.fullName,
    ).toBe('Duda Ferreira');
  });
});

describe('Validação da foto de perfil', () => {
  it('aceita JPG, PNG e WebP de até 5 MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(validateAvatarFile({ type, size: MAX_AVATAR_SIZE })).toBeNull();
    }
  });

  it('recusa formatos que não sejam imagens aceitas', () => {
    expect(validateAvatarFile({ type: 'image/gif', size: 1000 })).toBe(
      'Escolha uma imagem JPG, PNG ou WebP.',
    );
    expect(validateAvatarFile({ type: 'application/pdf', size: 1000 })).toBe(
      'Escolha uma imagem JPG, PNG ou WebP.',
    );
  });

  it('recusa arquivos maiores que 5 MB', () => {
    expect(
      validateAvatarFile({ type: 'image/png', size: MAX_AVATAR_SIZE + 1 }),
    ).toBe('A imagem deve ter no máximo 5 MB.');
  });
});

describe('Validação do perfil', () => {
  it('exige nome e um nome de usuário com @', () => {
    expect(validateProfile('', 'ana')).toEqual({
      name: 'Informe seu nome.',
      username: 'Use @ e de 3 a 30 letras minúsculas, números ou sublinhados.',
    });
    expect(validateProfile('Ana Souza', '@ana')).toEqual({});
  });
});
