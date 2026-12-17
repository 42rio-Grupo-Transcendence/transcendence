export interface Person {
  id: string;
  name: string;
  fullName: string;
  handle: string;
  status: string;
  avatar?: string;
  online: boolean;
}

export interface SocialState {
  friends: Person[];
  requests: Person[];
  sent: Person[];
}

export const INITIAL_FRIENDS: Person[] = [
  {
    id: 'ana',
    name: 'Ana',
    fullName: 'Ana Souza',
    handle: '@ana',
    status: 'online · lendo Duna',
    avatar: '/images/ana.jpg',
    online: true,
  },
  {
    id: 'leo',
    name: 'Leo',
    fullName: 'Leo Martins',
    handle: '@leo',
    status: '3 clubes em comum',
    avatar: '/images/leo.jpg',
    online: false,
  },
  {
    id: 'bia',
    name: 'Bia',
    fullName: 'Bia Lima',
    handle: '@bia',
    status: 'assistindo Planetes',
    online: true,
  },
];

export const INITIAL_REQUESTS: Person[] = [
  {
    id: 'caio',
    name: 'Caio',
    fullName: 'Caio Mendes',
    handle: '@caio',
    status: '2 clubes em comum',
    online: false,
  },
  {
    id: 'duda',
    name: 'Duda',
    fullName: 'Duda Ferreira',
    handle: '@duda',
    status: 'Fantasia e Clássicos em comum',
    online: false,
  },
];

export const PROFILE_DIRECTORY: Person[] = [
  ...INITIAL_FRIENDS,
  ...INITIAL_REQUESTS,
];

export const INITIAL_SOCIAL_STATE: SocialState = {
  friends: INITIAL_FRIENDS,
  requests: INITIAL_REQUESTS,
  sent: [],
};

export function acceptFriendRequest(
  state: SocialState,
  id: string,
): SocialState {
  const person = state.requests.find((request) => request.id === id);
  if (!person) return state;
  return {
    ...state,
    requests: state.requests.filter((request) => request.id !== id),
    friends: [...state.friends, person],
  };
}

export function declineFriendRequest(
  state: SocialState,
  id: string,
): SocialState {
  return {
    ...state,
    requests: state.requests.filter((request) => request.id !== id),
  };
}

export function removeFriend(state: SocialState, id: string): SocialState {
  return {
    ...state,
    friends: state.friends.filter((friend) => friend.id !== id),
  };
}

export const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
export const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp';
const AVATAR_TYPES = new Set(AVATAR_ACCEPT.split(','));

export function validateAvatarFile(
  file: Pick<File, 'type' | 'size'>,
): string | null {
  if (!AVATAR_TYPES.has(file.type))
    return 'Escolha uma imagem JPG, PNG ou WebP.';
  if (file.size > MAX_AVATAR_SIZE) return 'A imagem deve ter no máximo 5 MB.';
  return null;
}

export function validateProfile(
  name: string,
  username: string,
): { name?: string; username?: string } {
  const errors: { name?: string; username?: string } = {};
  if (!name.trim()) errors.name = 'Informe seu nome.';
  if (!/^@[a-z0-9_]{2,29}$/.test(username)) {
    errors.username =
      'Use @ e de 3 a 30 letras minúsculas, números ou sublinhados.';
  }
  return errors;
}
