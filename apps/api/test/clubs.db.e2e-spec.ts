import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request, { type Agent } from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';

process.env.JWT_ACCESS_SECRET ??= 'ci-test-secret-not-for-prod';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:8080';

const ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:8080';

describe('Clubs F01 (e2e, Postgres)', () => {
  let app: INestApplication<App>;
  let owner: Agent;
  let stranger: Agent;

  const suffix = `${Date.now()}`;
  const password = 'e2e-password-12';

  let publicId = '';
  let privateId = '';
  let inviteId = '';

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

    owner = request.agent(app.getHttpServer());
    stranger = request.agent(app.getHttpServer());

    await registerAndLogin(owner, 'owner');
    await registerAndLogin(stranger, 'stranger');
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  async function registerAndLogin(agent: Agent, role: string) {
    const username = `club_${role}_${suffix}`;
    const email = `club_${role}_${suffix}@example.com`;

    await agent
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .send({ username, email, password })
      .expect(201);

    await agent
      .post('/api/auth/login')
      .set('Origin', ORIGIN)
      .send({ email, password })
      .expect(200);
  }

  async function createClub(
    privacy: 'PUBLIC' | 'PRIVATE' | 'INVITE_ONLY',
    name: string,
  ) {
    const response = await owner
      .post('/api/clubs')
      .set('Origin', ORIGIN)
      .send({
        name,
        description: `Descricao ${privacy}`,
        language: 'pt-BR',
        rules: `Regras ${privacy}`,
        privacy,
      })
      .expect(201);

    expect(response.body.privacy).toBe(privacy);
    expect(response.body.rules).toBe(`Regras ${privacy}`);
    return response.body.id as string;
  }

  it('owner cria publico, privado e invite-only', async () => {
    publicId = await createClub('PUBLIC', `Publico ${suffix}`);
    privateId = await createClub('PRIVATE', `Privado ${suffix}`);
    inviteId = await createClub('INVITE_ONLY', `Convite ${suffix}`);
  });

  it('lista e detalhe respeitam privacidade', async () => {
    const ownerList = await owner.get('/api/clubs').expect(200);
    const strangerList = await stranger.get('/api/clubs').expect(200);

    const ownerIds = ownerList.body.map((club: { id: string }) => club.id);
    const strangerIds = strangerList.body.map(
      (club: { id: string }) => club.id,
    );

    expect(ownerIds).toEqual(
      expect.arrayContaining([publicId, privateId, inviteId]),
    );
    expect(strangerIds).toContain(publicId);
    expect(strangerIds).toContain(privateId);
    expect(strangerIds).not.toContain(inviteId);
    expect(strangerList.body[0]).not.toHaveProperty('rules');

    const publicView = await stranger.get(`/api/clubs/${publicId}`).expect(200);
    expect(publicView.body.rules).toBe('Regras PUBLIC');

    const privateView = await stranger
      .get(`/api/clubs/${privateId}`)
      .expect(200);
    expect(privateView.body.rules).toBeNull();

    await stranger.get(`/api/clubs/${inviteId}`).expect(404);
  });

  it('owner edita e a leitura seguinte reflete a mudanca', async () => {
    const updated = await owner
      .patch(`/api/clubs/${publicId}`)
      .set('Origin', ORIGIN)
      .send({
        name: `Publico editado ${suffix}`,
        description: 'Descricao editada',
        privacy: 'PRIVATE',
      })
      .expect(200);

    expect(updated.body.description).toBe('Descricao editada');
    expect(updated.body.privacy).toBe('PRIVATE');
    expect(updated.body.slug).toContain('publico-editado');

    const strangerView = await stranger
      .get(`/api/clubs/${publicId}`)
      .expect(200);
    expect(strangerView.body.rules).toBeNull();
    expect(strangerView.body.privacy).toBe('PRIVATE');
  });

  it('estranho nao administra', async () => {
    await stranger
      .patch(`/api/clubs/${privateId}`)
      .set('Origin', ORIGIN)
      .send({ description: 'nao' })
      .expect(403);

    await stranger
      .delete(`/api/clubs/${privateId}`)
      .query({ confirm: 'true' })
      .set('Origin', ORIGIN)
      .expect(403);

    await stranger
      .patch(`/api/clubs/${inviteId}`)
      .set('Origin', ORIGIN)
      .send({ description: 'nao' })
      .expect(404);

    await stranger
      .delete(`/api/clubs/${inviteId}`)
      .query({ confirm: 'true' })
      .set('Origin', ORIGIN)
      .expect(404);
  });

  it('owner so exclui com confirmacao', async () => {
    await owner
      .delete(`/api/clubs/${privateId}`)
      .set('Origin', ORIGIN)
      .expect(400);

    await owner.get(`/api/clubs/${privateId}`).expect(200);

    await owner
      .delete(`/api/clubs/${privateId}`)
      .query({ confirm: 'true' })
      .set('Origin', ORIGIN)
      .expect(204);

    await owner.get(`/api/clubs/${privateId}`).expect(404);

    await owner
      .delete(`/api/clubs/${privateId}`)
      .query({ confirm: 'true' })
      .set('Origin', ORIGIN)
      .expect(404);
  });
});
