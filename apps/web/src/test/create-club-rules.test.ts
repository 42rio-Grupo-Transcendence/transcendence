import { describe, expect, it } from 'vitest';
import {
  createClubSchema,
  addCreatedClub,
  referenceMedia,
} from '@/lib/create-club-rules';
import { CLUB_ART, INITIAL_MY_CLUBS } from '@/lib/my-clubs';

const input = {
  name: ' Leitores de Duna ',
  description: ' Um clube de leitura. ',
  language: 'Português' as const,
  privacy: 'public' as const,
  rules: 'Respeitar os participantes',
  mediaId: 'duna',
};
describe('CLB-04', () => {
  it('nome é obrigatório inclusive só espaços', () => {
    expect(createClubSchema.safeParse({ ...input, name: '   ' }).success).toBe(
      false,
    );
  });
  it('descrição é obrigatória inclusive só espaços', () => {
    expect(
      createClubSchema.safeParse({ ...input, description: '   ' }).success,
    ).toBe(false);
  });
  it('obra e regras são opcionais', () => {
    expect(
      createClubSchema.safeParse({ ...input, rules: '', mediaId: '' }).success,
    ).toBe(true);
  });
  it('pré-preenche somente obras válidas do catálogo', () => {
    expect(referenceMedia('duna')?.title).toBe('Duna');
    expect(referenceMedia('inexistente')).toBeUndefined();
    expect(
      createClubSchema.safeParse({ ...input, mediaId: 'inexistente' }).success,
    ).toBe(false);
  });
  it('criação guarda Dono e obra, sem abrir um ciclo', () => {
    const state = addCreatedClub(INITIAL_MY_CLUBS, input, 'novo-1');
    const club = state.clubs.find((item) => item.id === 'novo-1');
    expect(club?.badge).toBe('Dono');
    expect(club?.view).toBe('moderator');
    expect(club?.name).toBe('Leitores de Duna');
    expect(club?.detail?.cycle).toBeNull();
    expect(club?.referenceMediaId).toBe('duna');
    expect(club?.image).toBe(CLUB_ART.desert);
    expect(club?.detail?.image).toBe(CLUB_ART.desert);
    expect(INITIAL_MY_CLUBS.clubs).toHaveLength(4);
  });
  it('clube sem obra não ganha referência implícita', () => {
    const club = addCreatedClub(
      INITIAL_MY_CLUBS,
      { ...input, mediaId: '' },
      'novo-2',
    ).clubs.find((item) => item.id === 'novo-2');
    expect(club?.referenceMediaId).toBeUndefined();
    expect(club?.detail?.cycle).toBeNull();
  });
  it('chat geral continua sem spoilers com ou sem regras adicionais', () => {
    const club = addCreatedClub(
      INITIAL_MY_CLUBS,
      { ...input, rules: '' },
      'novo-3',
    ).clubs.find((item) => item.id === 'novo-3');
    expect(club?.detail?.rules).toEqual(['Chat geral sem spoilers']);
  });
  it('preserva idioma, privacidade e descrição', () => {
    const club = addCreatedClub(
      INITIAL_MY_CLUBS,
      { ...input, privacy: 'invite', language: 'Multilíngue' },
      'novo-4',
    ).clubs.find((item) => item.id === 'novo-4');
    expect(club?.detail).toMatchObject({
      privacy: 'invite',
      language: 'Multilíngue',
      members: 1,
      description: 'Um clube de leitura.',
    });
  });
  it('valida também na fronteira do estado demonstrativo', () => {
    expect(() =>
      addCreatedClub(INITIAL_MY_CLUBS, { ...input, name: '' }, 'novo-5'),
    ).toThrow();
  });
});
