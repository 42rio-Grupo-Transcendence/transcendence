export type ClubPrivacy = 'public' | 'private' | 'invite';
import { CLUB_ART } from '@/lib/my-clubs';

export interface ClubDetail {
  id: string;
  name: string;
  privacy: ClubPrivacy;
  language: string;
  members: number;
  description: string;
  image: string;
  cycle: {
    mediaId: string;
    title: string;
    cover: string;
    endsOn: string;
  } | null;
  rules: string[];
  /** Demo only: whether the visitor has a pending invite to an invite-only club. */
  invited?: boolean;
}

export const PRIVACY_LABEL: Record<ClubPrivacy, string> = {
  public: 'Clube público',
  private: 'Clube privado',
  invite: 'Clube por convite',
};

const RULES = [
  'Chat geral sem spoilers',
  'Marque o checkpoint em toda discussão',
  'Respeite o ritmo e as opiniões de cada participante',
];

const PREVIEW_IDS = [
  'sci-fi-after-dark',
  'classicos-em-30-dias',
  'ghibli-por-convite',
];
const CLUBS: Record<string, ClubDetail> = {
  'sci-fi-after-dark': {
    id: 'sci-fi-after-dark',
    name: 'Sci-Fi After Dark',
    privacy: 'public',
    language: 'Português',
    members: 18,
    description:
      'Um clube para ler e assistir ficção científica no seu ritmo, com conversa no momento certo.',
    image: '/images/club-sci-fi.jpg',
    cycle: {
      mediaId: 'duna',
      title: 'Duna',
      cover: '/images/duna.jpg',
      endsOn: '28 de dezembro',
    },
    rules: RULES,
  },
  'classicos-em-30-dias': {
    id: 'classicos-em-30-dias',
    name: 'Clássicos em 30 dias',
    privacy: 'private',
    language: 'Português',
    members: 9,
    description:
      'Um clássico por mês, lido com calma e discutido por checkpoints.',
    image: '/images/neuromancer.jpg',
    cycle: null,
    rules: RULES,
  },
  'ghibli-por-convite': {
    id: 'ghibli-por-convite',
    name: 'Studio Ghibli',
    privacy: 'invite',
    language: 'Português',
    members: 6,
    description: 'Maratonas de Ghibli entre amigos, um filme por semana.',
    image: '/images/planetes.jpg',
    cycle: null,
    rules: RULES,
  },
  'leitores-de-duna': {
    id: 'leitores-de-duna',
    name: 'Leitores de Duna',
    privacy: 'public',
    language: 'Português',
    members: 1,
    description:
      'Histórias e conversas entre dunas: um grupo para ler Duna com calma.',
    image: CLUB_ART.desert,
    cycle: null,
    rules: RULES,
  },
  'studio-ghibli-club': {
    id: 'studio-ghibli-club',
    name: 'Studio Ghibli Club',
    privacy: 'public',
    language: 'Português',
    members: 24,
    description:
      'Um encontro entre natureza, fantasia e as histórias do Studio Ghibli.',
    image: CLUB_ART.forest,
    cycle: null,
    rules: RULES,
  },
  'classicos-russos': {
    id: 'classicos-russos',
    name: 'Clássicos Russos',
    privacy: 'private',
    language: 'Português',
    members: 10,
    description:
      'Leituras compartilhadas dos clássicos russos, um capítulo de cada vez.',
    image: CLUB_ART.classics,
    cycle: null,
    rules: RULES,
  },
  'misterio-a-meia-noite': {
    id: 'misterio-a-meia-noite',
    name: 'Mistério à Meia-Noite',
    privacy: 'invite',
    language: 'Português',
    members: 8,
    description:
      'Pistas, livros e noites de mistério entre amigos, sempre sem antecipar o final.',
    image: CLUB_ART.mystery,
    cycle: null,
    rules: RULES,
  },
};

export const CLUB_PREVIEWS = PREVIEW_IDS.map((id) => ({
  id,
  privacy: CLUBS[id]!.privacy,
}));

/** Sci-Fi After Dark keeps unknown demo links useful until a real catalog exists. */
export function getClubDetail(id: string | undefined): ClubDetail {
  const club = id && Object.hasOwn(CLUBS, id) ? CLUBS[id] : undefined;
  return club ?? CLUBS['sci-fi-after-dark']!;
}

export function membersLabel(n: number) {
  return `${n} ${n === 1 ? 'membro' : 'membros'}`;
}

/** Q10: only public clubs show discussion previews to non-members. */
export function canPreviewDiscussions(club: ClubDetail, isMember: boolean) {
  return isMember || club.privacy === 'public';
}

export type ClubRole = 'visitor' | 'member' | 'moderator';

export const ROLE_LABEL: Record<ClubRole, string> = {
  visitor: 'Não membro',
  member: 'Membro',
  moderator: 'Moderador',
};

/** Demo-only member overview (CLB-03); not persisted. */
export interface ClubMemberOverview {
  online: number;
  chapter: number;
  progressPct: number;
  chatPreview: { author: string; text: string };
  poll: { title: string; votes: number; closesOn: string };
}

export const MEMBER_OVERVIEW: ClubMemberOverview = {
  online: 6,
  chapter: 8,
  progressPct: 35,
  chatPreview: { author: 'Leo', text: 'alguém vai na noite de discussão?' },
  poll: {
    title: 'Qual o próximo título?',
    votes: 14,
    closesOn: '14 de dezembro',
  },
};

export function onlineLabel(n: number) {
  return `${n} online`;
}

export function firstCycleText(mediaTitle?: string) {
  return mediaTitle
    ? `Abra o primeiro ciclo com ${mediaTitle} já selecionada.`
    : 'Escolha uma obra para iniciar o primeiro ciclo do clube.';
}

export function clubInvitationText(privacy: ClubPrivacy) {
  return privacy === 'public'
    ? 'Em clube público, qualquer membro convida amigos direto pela plataforma.'
    : 'Convide pessoas diretamente pelo nome de usuário na plataforma.';
}

/** Only owners/moderators can open the first cycle of a club without one. */
export function canOpenFirstCycle(club: ClubDetail, role: ClubRole) {
  return club.cycle === null && role === 'moderator';
}
