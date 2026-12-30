import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

type SeedUser = {
  username: string;
  email: string;
  password: string;
};

const users: SeedUser[] = [
  {
    username: 'admin',
    email: 'admin@commonroom.local',
    password: 'AdminPass123!',
  },
  {
    username: 'demo',
    email: 'demo@commonroom.local',
    password: 'DemoPass1234!',
  },
];

const mediaItems: SeedMedia[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    type: 'BOOK',
    title: 'Duna',
    originalTitle: 'Dune',
    synopsis:
      'Paul Atreides chega a Arrakis, o planeta do deserto e da especiaria.',
    releaseYear: 1965,
    progressUnit: 'PAGE',
    totalUnits: 688,
    genres: ['ficcao cientifica'],
    creators: ['Frank Herbert'],
    attributes: {
      publisher: 'Chilton Books',
      pageCount: 688,
    },
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    type: 'MOVIE',
    title: 'A Viagem de Chihiro',
    originalTitle: 'Sen to Chihiro no kamikakushi',
    synopsis:
      'Chihiro entra num mundo de espiritos e precisa libertar os pais.',
    releaseYear: 2001,
    progressUnit: 'MINUTE',
    totalUnits: 125,
    genres: ['animacao', 'fantasia'],
    creators: ['Hayao Miyazaki'],
    attributes: {
      director: 'Hayao Miyazaki',
      durationMinutes: 125,
    },
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    type: 'SERIES',
    title: 'Breaking Bad',
    synopsis: 'Um professor de quimica passa a produzir metanfetamina.',
    releaseYear: 2008,
    progressUnit: 'EPISODE',
    totalUnits: 62,
    genres: ['drama', 'crime'],
    creators: ['Vince Gilligan'],
    attributes: {
      seasonCount: 5,
      episodeCount: 62,
      status: 'ENDED',
    },
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
    type: 'ANIME',
    title: 'Cowboy Bebop',
    synopsis:
      'Cacadores de recompensas cruzam o sistema solar atras de trabalhos.',
    releaseYear: 1998,
    progressUnit: 'EPISODE',
    totalUnits: 26,
    genres: ['ficcao cientifica', 'acao'],
    creators: ['Shinichiro Watanabe'],
    attributes: {
      seasonCount: 1,
      episodeCount: 26,
      status: 'ENDED',
      studio: 'Sunrise',
    },
  },
];

type SeedMedia = {
  id: string;
  type: 'BOOK' | 'MOVIE' | 'SERIES' | 'ANIME';
  title: string;
  originalTitle?: string;
  synopsis?: string;
  releaseYear?: number;
  progressUnit: 'PAGE' | 'CHAPTER' | 'MINUTE' | 'EPISODE' | 'PERCENT';
  totalUnits: number;
  genres: string[];
  creators: string[];
  attributes: {
    isbn?: string;
    publisher?: string;
    pageCount?: number;
    director?: string;
    durationMinutes?: number;
    seasonCount?: number;
    episodeCount?: number;
    status?: string;
    studio?: string;
  };
};

async function main() {
  for (const user of users) {
    const passwordHash = await argon2.hash(user.password, {
      type: argon2.argon2id,
    });

    const email = user.email.trim().toLowerCase();

    await prisma.user.upsert({
      where: { email },
      create: {
        username: user.username,
        email,
        passwordHash,
      },
      update: {
        username: user.username,
        passwordHash,
      },
    });

    console.log(`seeded user: ${email}`);
  }

  for (const item of mediaItems) {
    await prisma.media.upsert({
      where: { id: item.id },
      create: {
        id: item.id,
        type: item.type,
        title: item.title,
        originalTitle: item.originalTitle,
        synopsis: item.synopsis,
        releaseYear: item.releaseYear,
        progressUnit: item.progressUnit,
        totalUnits: item.totalUnits,
        externalSource: 'LOCAL',
        metadata: {
          create: {
            genres: item.genres,
            creators: item.creators,
            attributes: item.attributes,
          },
        },
      },
      update: {
        type: item.type,
        title: item.title,
        originalTitle: item.originalTitle,
        synopsis: item.synopsis,
        releaseYear: item.releaseYear,
        progressUnit: item.progressUnit,
        totalUnits: item.totalUnits,
        externalSource: 'LOCAL',
        metadata: {
          upsert: {
            create: {
              genres: item.genres,
              creators: item.creators,
              attributes: item.attributes,
            },
            update: {
              genres: item.genres,
              creators: item.creators,
              attributes: item.attributes,
            },
          },
        },
      },
    });

    console.log(`seeded media: ${item.title}`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
