import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import cookieParser from 'cookie-parser';
import request, { type Agent } from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';

process.env.JWT_ACCESS_SECRET ??= 'ci-test-secret-not-for-prod';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:8080';

const ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:8080';

describe('Media catalog F01 (e2e, Postgres)', () => {
  let app: INestApplication<App>;
  let user: Agent;
  const prisma = new PrismaClient();

  const suffix = `${Date.now()}`;
  const password = 'e2e-password-12';

  let bookId = '';
  let movieId = '';
  let seriesId = '';
  let animeId = '';
  let brokenSeriesId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    user = request.agent(app.getHttpServer());

    const username = `media_${suffix}`;
    const email = `media_${suffix}@example.com`;

    await user
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .send({ username, email, password })
      .expect(201);

    await user
      .post('/api/auth/login')
      .set('Origin', ORIGIN)
      .send({ email, password })
      .expect(200);

    bookId = await createMedia({
      type: 'BOOK',
      title: `Livro ${suffix}`,
      progressUnit: 'PAGE',
      totalUnits: 200,
      attributes: { pageCount: 200 },
    });
    movieId = await createMedia({
      type: 'MOVIE',
      title: `Filme ${suffix}`,
      progressUnit: 'MINUTE',
      totalUnits: 110,
      attributes: { durationMinutes: 110 },
    });
    seriesId = await createMedia({
      type: 'SERIES',
      title: `Serie ${suffix}`,
      progressUnit: 'EPISODE',
      totalUnits: 10,
      attributes: { seasonCount: 1, episodeCount: 10 },
    });
    animeId = await createMedia({
      type: 'ANIME',
      title: `Anime ${suffix}`,
      progressUnit: 'EPISODE',
      totalUnits: 12,
      attributes: { seasonCount: 1, episodeCount: 12 },
    });
    brokenSeriesId = await createMedia({
      type: 'SERIES',
      title: `Serie quebrada ${suffix}`,
      progressUnit: 'EPISODE',
      totalUnits: 10,
      attributes: { seasonCount: 1, episodeCount: 3 },
    });
  });

  afterAll(async () => {
    await prisma.media.deleteMany({
      where: {
        id: { in: [bookId, movieId, seriesId, animeId, brokenSeriesId] },
      },
    });
    await prisma.$disconnect();

    if (app) {
      await app.close();
    }
  });

  async function createMedia(input: {
    type: 'BOOK' | 'MOVIE' | 'SERIES' | 'ANIME';
    title: string;
    progressUnit: 'PAGE' | 'MINUTE' | 'EPISODE';
    totalUnits: number;
    attributes: Record<string, number>;
  }) {
    const media = await prisma.media.create({
      data: {
        type: input.type,
        title: input.title,
        progressUnit: input.progressUnit,
        totalUnits: input.totalUnits,
        metadata: {
          create: {
            genres: ['teste'],
            creators: ['e2e'],
            attributes: input.attributes,
          },
        },
      },
    });

    return media.id;
  }

  it('recusa leitura sem sessao, id invalido e obra inexistente', async () => {
    await request(app.getHttpServer()).get(`/api/media/${bookId}`).expect(401);

    await user.get('/api/media/nao-e-uuid').expect(400);

    await user
      .get('/api/media/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9')
      .expect(404);
  });

  it('abre os quatro tipos com ficha e sequenceValid', async () => {
    const book = await user.get(`/api/media/${bookId}`).expect(200);
    expect(book.body.type).toBe('BOOK');
    expect(book.body.progressUnit).toBe('PAGE');
    expect(book.body.coverUrl).toBeNull();
    expect(book.body.sequenceValid).toBe(true);
    expect(book.body.attributes.pageCount).toBe(200);

    const movie = await user.get(`/api/media/${movieId}`).expect(200);
    expect(movie.body.type).toBe('MOVIE');
    expect(movie.body.sequenceValid).toBe(true);

    const series = await user.get(`/api/media/${seriesId}`).expect(200);
    expect(series.body.type).toBe('SERIES');
    expect(series.body.attributes.episodeCount).toBe(10);
    expect(series.body.sequenceValid).toBe(true);

    const anime = await user.get(`/api/media/${animeId}`).expect(200);
    expect(anime.body.type).toBe('ANIME');
    expect(anime.body.sequenceValid).toBe(true);
  });

  it('marca serie com episodeCount incoerente como sequenceValid false', async () => {
    const broken = await user.get(`/api/media/${brokenSeriesId}`).expect(200);
    expect(broken.body.sequenceValid).toBe(false);
  });

  it('lista o catalogo paginado e recusa query invalida', async () => {
    await request(app.getHttpServer()).get('/api/media').expect(401);

    const page1 = await user.get('/api/media?page=1&limit=2').expect(200);
    expect(page1.body.page).toBe(1);
    expect(page1.body.limit).toBe(2);
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.total).toBeGreaterThanOrEqual(5);
    expect(page1.body.items[0].title).toBeDefined();
    expect(page1.body.items[0].synopsis).toBeUndefined();

    const page2 = await user.get('/api/media?page=2&limit=2').expect(200);
    const idsPage1 = page1.body.items.map((item: { id: string }) => item.id);
    const idsPage2 = page2.body.items.map((item: { id: string }) => item.id);
    const overlap = idsPage1.filter((id: string) => idsPage2.includes(id));
    expect(overlap).toEqual([]);

    await user.get('/api/media?page=0').expect(400);
    await user.get('/api/media?limit=100').expect(400);

    const detail = await user.get(`/api/media/${bookId}`).expect(200);
    expect(detail.body.id).toBe(bookId);
  });
});