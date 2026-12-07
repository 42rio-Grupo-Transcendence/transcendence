import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';

process.env.JWT_ACCESS_SECRET ??= 'ci-test-secret-not-for-prod';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:8080';

const ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:8080';

describe('Auth (e2e, Postgres)', () => {
  let app: INestApplication<App>;
  const suffix = `${Date.now()}`;
  const username = `e2e_user_${suffix}`;
  const email = `e2e_${suffix}@example.com`;
  const password = 'e2e-password-12';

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
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('POST /api/auth/register cria usuário sem passwordHash nem createdAt', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .send({ username, email, password })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      username,
      email,
    });
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(response.body).not.toHaveProperty('createdAt');
  });

  it('POST /api/auth/login autentica o usuário criado', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Origin', ORIGIN)
      .send({ email, password })
      .expect(200);

    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        username,
        email,
      },
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });
});
