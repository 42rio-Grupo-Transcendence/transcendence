import { describe, expect, it } from 'vitest';
import {
  INITIAL_MY_CLUBS,
  acceptClubInvite,
  declineClubInvite,
} from '@/lib/my-clubs';

describe('CLB-01', () => {
  it('aceitar move Mistério para Meus clubes e zera os convites', () => {
    const state = acceptClubInvite(INITIAL_MY_CLUBS, 'misterio-a-meia-noite');
    expect(state.clubs.map((club) => club.name)).toContain(
      'Mistério à Meia-Noite',
    );
    expect(state.clubs).toHaveLength(5);
    expect(state.invites).toHaveLength(0);
  });
  it('recusar remove o convite sem adicionar o clube', () => {
    const state = declineClubInvite(INITIAL_MY_CLUBS, 'misterio-a-meia-noite');
    expect(state.clubs).toHaveLength(4);
    expect(state.invites).toHaveLength(0);
  });
  it('aceitar duas vezes não duplica o clube', () => {
    const state = acceptClubInvite(INITIAL_MY_CLUBS, 'misterio-a-meia-noite');
    expect(acceptClubInvite(state, 'misterio-a-meia-noite').clubs).toHaveLength(
      5,
    );
  });
  it('Leitores de Duna já tem Duna como referência do primeiro ciclo', () => {
    expect(
      INITIAL_MY_CLUBS.clubs.find((club) => club.id === 'leitores-de-duna')
        ?.referenceMediaId,
    ).toBe('duna');
  });
  it('os cards mantêm os papéis e o pedido enviado do briefing', () => {
    expect(
      INITIAL_MY_CLUBS.clubs.map(({ id, view, requested }) => ({
        id,
        view,
        requested,
      })),
    ).toEqual([
      { id: 'sci-fi-after-dark', view: 'member', requested: undefined },
      { id: 'leitores-de-duna', view: 'moderator', requested: undefined },
      { id: 'studio-ghibli-club', view: 'moderator', requested: undefined },
      { id: 'classicos-russos', view: 'visitor', requested: true },
    ]);
  });
});
