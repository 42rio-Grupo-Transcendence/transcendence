import type { ClubDetail, ClubRole } from '@/lib/club-data';
// Club art is not available yet: every club uses the neutral placeholder until real images exist.
const CLUB_PLACEHOLDER = '/images/club-placeholder.svg';

export const CLUB_ART = {
  desert: CLUB_PLACEHOLDER,
  forest: CLUB_PLACEHOLDER,
  classics: CLUB_PLACEHOLDER,
  mystery: CLUB_PLACEHOLDER,
};

export interface MyClub {
  id: string;
  name: string;
  image: string;
  subtitle: string;
  badge?: 'Dono' | 'Mod' | 'Pendente';
  view: ClubRole;
  requested?: boolean;
  detail?: ClubDetail;
  referenceMediaId?: string;
}

export interface ClubInvite {
  club: MyClub;
  invitedBy: string;
}
export interface MyClubsState {
  clubs: MyClub[];
  invites: ClubInvite[];
}

export const INITIAL_MY_CLUBS: MyClubsState = {
  clubs: [
    {
      id: 'sci-fi-after-dark',
      name: 'Sci-Fi After Dark',
      image: '/images/club-sci-fi.jpg',
      subtitle: 'Membro · Duna em andamento · 3 novas',
      view: 'member',
    },
    {
      id: 'leitores-de-duna',
      name: 'Leitores de Duna',
      image: CLUB_ART.desert,
      subtitle: 'Dono · 2 pedidos para revisar',
      badge: 'Dono',
      view: 'moderator',
      referenceMediaId: 'duna',
    },
    {
      id: 'studio-ghibli-club',
      name: 'Studio Ghibli Club',
      image: CLUB_ART.forest,
      subtitle: 'Moderadora · poll aberta',
      badge: 'Mod',
      view: 'moderator',
    },
    {
      id: 'classicos-russos',
      name: 'Clássicos Russos',
      image: CLUB_ART.classics,
      subtitle: 'Privado · pedido enviado, aguardando',
      badge: 'Pendente',
      view: 'visitor',
      requested: true,
    },
  ],
  invites: [
    {
      invitedBy: 'Bia',
      club: {
        id: 'misterio-a-meia-noite',
        name: 'Mistério à Meia-Noite',
        image: CLUB_ART.mystery,
        subtitle: 'Membro · Clube por convite',
        view: 'member',
      },
    },
  ],
};

export function acceptClubInvite(
  state: MyClubsState,
  id: string,
): MyClubsState {
  const invite = state.invites.find((item) => item.club.id === id);
  if (!invite) return state;
  return {
    clubs: state.clubs.some((club) => club.id === id)
      ? state.clubs
      : [...state.clubs, invite.club],
    invites: state.invites.filter((item) => item.club.id !== id),
  };
}

export function declineClubInvite(
  state: MyClubsState,
  id: string,
): MyClubsState {
  return {
    ...state,
    invites: state.invites.filter((item) => item.club.id !== id),
  };
}
