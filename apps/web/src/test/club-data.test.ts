import { describe, expect, it } from 'vitest';
import {
  canPreviewDiscussions,
  clubInvitationText,
  firstCycleText,
  getClubDetail,
  membersLabel,
} from '@/lib/club-data';
describe('clube', () => {
  it('fallback é Sci-Fi After Dark', () =>
    expect(getClubDetail('x').id).toBe('sci-fi-after-dark'));
  it('18 membros', () =>
    expect(membersLabel(getClubDetail('sci-fi-after-dark').members)).toBe(
      '18 membros',
    ));
  it('público mostra discussões a não membros', () =>
    expect(
      canPreviewDiscussions(getClubDetail('sci-fi-after-dark'), false),
    ).toBe(true));
  it('privado esconde de não membros', () =>
    expect(
      canPreviewDiscussions(getClubDetail('classicos-em-30-dias'), false),
    ).toBe(false));
  it('por convite esconde de não membros', () =>
    expect(
      canPreviewDiscussions(getClubDetail('ghibli-por-convite'), false),
    ).toBe(false));
});

import {
  canOpenFirstCycle,
  getClubDetail as gcd,
  onlineLabel,
} from '@/lib/club-data';
describe('CLB-03 member view rules', () => {
  it('shows a real online count', () => {
    expect(onlineLabel(6)).toBe('6 online');
  });
  it('only moderators open the first cycle of a club without one', () => {
    const noCycle = { ...gcd('sci-fi-after-dark'), cycle: null };
    expect(canOpenFirstCycle(noCycle, 'moderator')).toBe(true);
    expect(canOpenFirstCycle(noCycle, 'member')).toBe(false);
    expect(canOpenFirstCycle(gcd('sci-fi-after-dark'), 'moderator')).toBe(
      false,
    );
  });
  it('Leitores de Duna abre como clube de Dono com um membro e sem ciclo', () => {
    const club = gcd('leitores-de-duna');
    expect(club.members).toBe(1);
    expect(club.cycle).toBeNull();
    expect(membersLabel(club.members)).toBe('1 membro');
  });
  it('mostra Duna selecionada ou pede uma obra no primeiro ciclo', () => {
    expect(firstCycleText('Duna')).toBe(
      'Abra o primeiro ciclo com Duna já selecionada.',
    );
    expect(firstCycleText()).toBe(
      'Escolha uma obra para iniciar o primeiro ciclo do clube.',
    );
  });
  it('adapta o convite à privacidade', () => {
    expect(clubInvitationText('public')).toBe(
      'Em clube público, qualquer membro convida amigos direto pela plataforma.',
    );
    expect(clubInvitationText('private')).toBe(
      'Convide pessoas diretamente pelo nome de usuário na plataforma.',
    );
    expect(clubInvitationText('invite')).toBe(
      'Convide pessoas diretamente pelo nome de usuário na plataforma.',
    );
  });
});
