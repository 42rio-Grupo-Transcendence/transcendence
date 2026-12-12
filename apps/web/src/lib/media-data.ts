export type MediaKind = 'Livro' | 'Filme' | 'Anime';

export interface MediaClub {
  id: string;
  name: string;
  privacy: 'Público' | 'Privado';
  cycle: string;
  icon: 'sci-fi' | 'classics';
}

export interface MediaReview {
  id: string;
  author: string;
  rating: number;
  spoiler: boolean;
  text: string;
}

export interface MediaDetail {
  id: string;
  title: string;
  by: string;
  kind: MediaKind;
  year: number;
  genres: string[];
  cover: string;
  synopsis: string;
  clubs: MediaClub[];
  reviews: MediaReview[];
}

const MEDIA_DETAILS: Record<string, MediaDetail> = {
  duna: {
    id: 'duna',
    title: 'Duna',
    by: 'Frank Herbert',
    kind: 'Livro',
    year: 1965,
    genres: ['Ficção científica'],
    cover: '/images/duna.jpg',
    synopsis:
      'Em um futuro distante, o jovem Paul Atreides viaja com sua família para o desértico planeta Arrakis — única fonte da especiaria melange, a substância mais valiosa do universo — e se vê no centro de uma disputa política e ecológica que mudará o destino da humanidade.',
    clubs: [
      {
        id: 'sci-fi-after-dark',
        name: 'Sci-Fi After Dark',
        privacy: 'Público',
        cycle: 'ciclo de Duna em andamento',
        icon: 'sci-fi',
      },
      {
        id: 'classicos-em-30-dias',
        name: 'Clássicos em 30 dias',
        privacy: 'Privado',
        cycle: 'sem ciclo ativo',
        icon: 'classics',
      },
    ],
    reviews: [
      {
        id: 'leo-duna',
        author: 'Leo',
        rating: 4,
        spoiler: true,
        text: 'A jornada de Paul ganha uma força impressionante quando as escolhas pessoais passam a afetar todo um povo. A política e a religião se misturam de um jeito que me deixou pensando por dias.',
      },
      {
        id: 'ana-duna',
        author: 'Ana',
        rating: 5,
        spoiler: false,
        text: 'Arrakis parece vivo: a ecologia, as intrigas e as diferentes culturas tornam cada capítulo uma descoberta. É uma leitura densa, mas muito recompensadora.',
      },
    ],
  },
  neuromancer: {
    id: 'neuromancer',
    title: 'Neuromancer',
    by: 'William Gibson',
    kind: 'Livro',
    year: 1984,
    genres: ['Ficção científica'],
    cover: '/images/neuromancer.jpg',
    synopsis:
      'Case, um hacker em dificuldades, recebe uma última chance de recuperar seu lugar no ciberespaço. Para isso, precisa aceitar um trabalho misterioso que o levará por megalópoles, inteligências artificiais e uma rede onde nada é exatamente o que parece.',
    clubs: [],
    reviews: [],
  },
  'a-chegada': {
    id: 'a-chegada',
    title: 'A Chegada',
    by: 'Denis Villeneuve',
    kind: 'Filme',
    year: 2016,
    genres: ['Ficção científica', 'Drama'],
    cover: '/images/chegada.jpg',
    synopsis:
      'Quando naves extraterrestres surgem em diferentes pontos do planeta, a linguista Louise Banks é chamada para estabelecer contato. Enquanto a tensão entre os países cresce, ela tenta compreender uma linguagem capaz de transformar nossa percepção do mundo.',
    clubs: [],
    reviews: [],
  },
  planetes: {
    id: 'planetes',
    title: 'Planetes',
    by: 'Sunrise',
    kind: 'Anime',
    year: 2003,
    genres: ['Ficção científica', 'Drama'],
    cover: '/images/planetes.jpg',
    synopsis:
      'Em um futuro de viagens espaciais cotidianas, uma equipe recolhe detritos que ameaçam naves e estações orbitais. Entre turnos difíceis e grandes ambições, seus integrantes descobrem o significado de trabalhar longe de casa sem perder de vista a Terra.',
    clubs: [],
    reviews: [],
  },
};

/** Duna keeps direct or malformed demo links useful until a real catalog exists. */
export function getMediaDetail(id: string | undefined): MediaDetail {
  const detail =
    id && Object.hasOwn(MEDIA_DETAILS, id) ? MEDIA_DETAILS[id] : undefined;
  return detail ?? MEDIA_DETAILS['duna']!;
}
