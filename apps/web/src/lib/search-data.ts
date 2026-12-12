export type Tab = 'midias' | 'clubes' | 'pessoas';
export const TABS: { id: Tab; label: string }[] = [
  { id: 'midias', label: 'Mídias' },
  { id: 'clubes', label: 'Clubes' },
  { id: 'pessoas', label: 'Pessoas' },
];

export const MEDIA = [
  {
    id: 'duna',
    title: 'Duna',
    by: 'Frank Herbert',
    kind: 'Livros',
    year: 1965,
    genres: ['Ficção científica', 'Clássicos'],
    rating: 4.6,
    cover: '/images/duna.jpg',
  },
  {
    id: 'neuromancer',
    title: 'Neuromancer',
    by: 'William Gibson',
    kind: 'Livros',
    year: 1984,
    genres: ['Ficção científica'],
    rating: 4.2,
    cover: '/images/neuromancer.jpg',
  },
  {
    id: 'a-chegada',
    title: 'A Chegada',
    by: 'Denis Villeneuve',
    kind: 'Filmes',
    year: 2016,
    genres: ['Ficção científica', 'Drama'],
    rating: 4.4,
    cover: '/images/chegada.jpg',
  },
  {
    id: 'planetes',
    title: 'Planetes',
    by: '',
    kind: 'Animes',
    year: 2003,
    genres: ['Ficção científica', 'Drama'],
    rating: 4.5,
    cover: '/images/planetes.jpg',
  },
];
export const CLUBS = [
  {
    id: 'sci-fi-after-dark',
    name: 'Sci-Fi After Dark',
    privacy: 'Público',
    members: 18,
    now: 'Lendo Duna',
    lang: 'Português',
    keywords: 'ficção científica sci-fi duna',
  },
  {
    id: 'studio-ghibli-club',
    name: 'Studio Ghibli Club',
    privacy: 'Público',
    members: 20,
    now: 'Assistindo Princesa Mononoke',
    lang: 'Português',
    keywords: 'anime studio ghibli animação',
  },
  {
    id: 'classicos-em-30-dias',
    name: 'Clássicos em 30 dias',
    privacy: 'Privado',
    members: 14,
    now: '',
    lang: 'Português',
    keywords: 'clássicos literatura',
  },
];
export const PEOPLE = [
  {
    id: 'ana',
    name: 'Ana',
    handle: '@ana',
    online: true,
    genres: ['Ficção científica', 'Animes'],
    avatar: '/images/ana.jpg',
  },
  {
    id: 'leo',
    name: 'Leo',
    handle: '@leo',
    online: false,
    genres: ['Ficção científica', 'Clássicos'],
    avatar: '/images/leo.jpg',
  },
  {
    id: 'bia',
    name: 'Bia',
    handle: '@bia',
    online: true,
    genres: ['Fantasia', 'Mistério'],
    avatar: '',
  },
];

export interface Filters {
  q: string;
  tipo: string;
  genero: string;
  ano: string;
  ordem: string;
  privacidade: string;
  atividade: string;
  idioma: string;
  afinidade: string;
  status: string;
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
const matches = (q: string, ...fields: string[]) =>
  !q || fields.some((f) => norm(f).includes(norm(q)));

export function searchMedia(f: Filters) {
  const list = MEDIA.filter(
    (m) =>
      matches(f.q, m.title, m.by, m.kind, ...m.genres) &&
      (!f.tipo || m.kind === f.tipo) &&
      (!f.genero || m.genres.includes(f.genero)) &&
      (!f.ano ||
        (f.ano === '2020+'
          ? m.year >= 2020
          : f.ano === '2000-2019'
            ? m.year >= 2000 && m.year < 2020
            : m.year < 2000)),
  );
  if (f.ordem === 'recentes') return [...list].sort((a, b) => b.year - a.year);
  if (f.ordem === 'avaliados')
    return [...list].sort((a, b) => b.rating - a.rating);
  return list;
}
export function searchClubs(f: Filters) {
  const list = CLUBS.filter(
    (c) =>
      matches(f.q, c.name, c.keywords, c.now) &&
      (!f.privacidade || c.privacy === f.privacidade) &&
      (!f.idioma || c.lang === f.idioma) &&
      (f.atividade !== 'ativo' || c.now !== ''),
  );
  return f.ordem === 'membros'
    ? [...list].sort((a, b) => b.members - a.members)
    : list;
}
export function searchPeople(f: Filters) {
  return PEOPLE.filter(
    (p) =>
      matches(f.q, p.name, p.handle, ...p.genres) &&
      (!f.afinidade || p.genres.includes(f.afinidade)) &&
      (f.status !== 'online' || p.online),
  );
}
export const resultsLabel = (n: number) =>
  n === 1 ? '1 resultado' : `${n} resultados`;

/** Per-tab quick picks shown only while the search field is empty; "Pessoas" has none. */
export const QUICK_SUGGESTIONS: Record<
  Tab,
  { chips: string[]; hint: string } | undefined
> = {
  midias: {
    chips: ['Ficção científica', 'Duna', 'A Chegada'],
    hint: 'Ou use os filtros acima para explorar o catálogo.',
  },
  clubes: {
    chips: ['Sci-Fi After Dark', 'Studio Ghibli', 'Clássicos'],
    hint: 'Ou use os filtros acima para encontrar um clube.',
  },
  pessoas: undefined,
};
