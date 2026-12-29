import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request, { type Agent } from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';

process.env.JWT_ACCESS_SECRET ??= 'ci-test-secret-not-for-prod';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:8080';

const ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:8080';

describe('Club members F02 (e2e, Postgres)', () => {
  let app: INestApplication<App>;
  let owner: Agent;
  let moderator: Agent;
  let member: Agent;
  let stranger: Agent;

  const suffix = `${Date.now()}`;
  const password = 'e2e-password-12';

  let ownerId = '';
  let moderatorId = '';
  let memberId = '';
  let strangerId = '';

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
    moderator = request.agent(app.getHttpServer());
    member = request.agent(app.getHttpServer());
    stranger = request.agent(app.getHttpServer());

    ownerId = await registerAndLogin(owner, 'owner');
    moderatorId = await registerAndLogin(moderator, 'moderator');
    memberId = await registerAndLogin(member, 'member');
    strangerId = await registerAndLogin(stranger, 'stranger');
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  async function registerAndLogin(agent: Agent, role: string) {
    const username = `f02_${role}_${suffix}`;
    const email = `f02_${role}_${suffix}@example.com`;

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

    const me = await agent.get('/api/auth/me').expect(200);
    return me.body.id as string;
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

    return response.body.id as string;
  }

  it('owner cria clubes e ja e membro ACTIVE', async () => {
    publicId = await createClub('PUBLIC', `Publico F02 ${suffix}`);
    privateId = await createClub('PRIVATE', `Privado F02 ${suffix}`);
    inviteId = await createClub('INVITE_ONLY', `Convite F02 ${suffix}`);

    const members = await owner
      .get(`/api/clubs/${publicId}/members`)
      .expect(200);
    expect(members.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: ownerId,
          role: 'OWNER',
          status: 'ACTIVE',
        }),
      ]),
    );
  });

  it('PUBLIC tem leitura aberta e join direto', async () => {
    const before = await stranger.get(`/api/clubs/${publicId}`).expect(200);
    expect(before.body.rules).toBe('Regras PUBLIC');

    const joined = await stranger
      .post(`/api/clubs/${publicId}/join`)
      .set('Origin', ORIGIN)
      .expect(201);
    expect(joined.body.status).toBe('ACTIVE');
    expect(joined.body.role).toBe('MEMBER');

    await stranger
      .post(`/api/clubs/${publicId}/join`)
      .set('Origin', ORIGIN)
      .expect(409);
  });

  it('PRIVATE cria PENDING e esconde rules ate a aprovacao', async () => {
    const pending = await member
      .post(`/api/clubs/${privateId}/join`)
      .set('Origin', ORIGIN)
      .expect(201);
    expect(pending.body.status).toBe('PENDING');

    const hidden = await member.get(`/api/clubs/${privateId}`).expect(200);
    expect(hidden.body.rules).toBeNull();

    await member.get(`/api/clubs/${privateId}/requests`).expect(403);

    const approved = await owner
      .post(`/api/clubs/${privateId}/requests/${memberId}/approve`)
      .set('Origin', ORIGIN)
      .expect(201);
    expect(approved.body.status).toBe('ACTIVE');

    const visible = await member.get(`/api/clubs/${privateId}`).expect(200);
    expect(visible.body.rules).toBe('Regras PRIVATE');
  });

  it('recusa apaga o pedido e permite novo join', async () => {
    await stranger
      .post(`/api/clubs/${privateId}/join`)
      .set('Origin', ORIGIN)
      .expect(201);

    await owner
      .post(`/api/clubs/${privateId}/requests/${strangerId}/reject`)
      .set('Origin', ORIGIN)
      .expect(204);

    const again = await stranger
      .post(`/api/clubs/${privateId}/join`)
      .set('Origin', ORIGIN)
      .expect(201);
    expect(again.body.status).toBe('PENDING');

    await owner
      .post(`/api/clubs/${privateId}/requests/${strangerId}/reject`)
      .set('Origin', ORIGIN)
      .expect(204);
  });

  it('INVITE_ONLY some, convite revela, aceite libera rules', async () => {
    await stranger.get(`/api/clubs/${inviteId}`).expect(404);

    const invited = await owner
      .post(`/api/clubs/${inviteId}/invites`)
      .set('Origin', ORIGIN)
      .send({ userId: strangerId })
      .expect(201);
    expect(invited.body.status).toBe('INVITED');

    const preview = await stranger.get(`/api/clubs/${inviteId}`).expect(200);
    expect(preview.body.rules).toBeNull();

    const accepted = await stranger
      .post(`/api/clubs/${inviteId}/invites/accept`)
      .set('Origin', ORIGIN)
      .expect(201);
    expect(accepted.body.status).toBe('ACTIVE');

    const interior = await stranger.get(`/api/clubs/${inviteId}`).expect(200);
    expect(interior.body.rules).toBe('Regras INVITE_ONLY');
  });

  it('owner promove moderator e o moderator opera sem administrar', async () => {
    await moderator
      .post(`/api/clubs/${privateId}/join`)
      .set('Origin', ORIGIN)
      .expect(201);

    await owner
      .post(`/api/clubs/${privateId}/requests/${moderatorId}/approve`)
      .set('Origin', ORIGIN)
      .expect(201);

    const promoted = await owner
      .patch(`/api/clubs/${privateId}/members/${moderatorId}`)
      .set('Origin', ORIGIN)
      .send({ role: 'MODERATOR' })
      .expect(200);
    expect(promoted.body.role).toBe('MODERATOR');

    await stranger
      .post(`/api/clubs/${privateId}/join`)
      .set('Origin', ORIGIN)
      .expect(201);

    await moderator
      .post(`/api/clubs/${privateId}/requests/${strangerId}/approve`)
      .set('Origin', ORIGIN)
      .expect(201);

    await moderator
      .patch(`/api/clubs/${privateId}`)
      .set('Origin', ORIGIN)
      .send({ description: 'nao' })
      .expect(403);

    await member
      .post(`/api/clubs/${privateId}/requests/${strangerId}/approve`)
      .set('Origin', ORIGIN)
      .expect(403);
  });

  it('remocao respeita a modalidade e o owner nao sai', async () => {
    await owner
      .delete(`/api/clubs/${privateId}/members/${memberId}`)
      .set('Origin', ORIGIN)
      .expect(204);

    const privateView = await member.get(`/api/clubs/${privateId}`).expect(200);
    expect(privateView.body.rules).toBeNull();

    await owner
      .delete(`/api/clubs/${inviteId}/members/${strangerId}`)
      .set('Origin', ORIGIN)
      .expect(204);

    await stranger.get(`/api/clubs/${inviteId}`).expect(404);

    await stranger
      .post(`/api/clubs/${publicId}/leave`)
      .set('Origin', ORIGIN)
      .expect(204);

    const publicView = await stranger.get(`/api/clubs/${publicId}`).expect(200);
    expect(publicView.body.rules).toBe('Regras PUBLIC');

    await owner
      .post(`/api/clubs/${publicId}/leave`)
      .set('Origin', ORIGIN)
      .expect(409);
  });
});
