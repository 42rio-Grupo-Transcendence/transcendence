import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';

import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { generateRefreshToken, hashRefreshToken } from './refresh-token.util';

describe('AuthService', () => {
  let service: AuthService;

  const sessionId = 'session-123';
  const userId = 'user-123';

  let refreshToken: string;

  const prismaMock = {
    user: {
      create: jest.fn(),
      findUnique: jest.fn(),
    },
    session: {
      create: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const jwtMock = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    refreshToken = generateRefreshToken(sessionId);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
        {
          provide: JwtService,
          useValue: jwtMock,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    prismaMock.session.findUnique.mockResolvedValue({
      id: sessionId,
      userId,
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      revokedAt: null,
    });

    prismaMock.session.updateMany.mockResolvedValue({
      count: 1,
    });

    jwtMock.signAsync.mockResolvedValue('new-access-token');
  });

  describe('register', () => {
    it('deve cadastrar usuário com senha protegida por Argon2id', async () => {
      const dto = {
        username: 'raquel',
        email: '  RAQUEL@example.com  ',
        password: 'SenhaSegura123!',
      };

      const createdUser = {
        id: userId,
        username: 'raquel',
        email: 'raquel@example.com',
        createdAt: new Date('2026-01-01'),
      };

      prismaMock.user.create.mockResolvedValue(createdUser);

      const result = await service.register(dto);

      expect(result).toEqual(createdUser);

      expect(prismaMock.user.create).toHaveBeenCalledTimes(1);

      const createArgs = prismaMock.user.create.mock.calls[0][0];

      expect(createArgs.data.username).toBe('raquel');

      expect(createArgs.data.email).toBe('raquel@example.com');

      expect(createArgs.data.passwordHash).not.toBe(dto.password);

      expect(createArgs.data.passwordHash).toMatch(/^\$argon2id\$/);

      expect(
        await argon2.verify(createArgs.data.passwordHash, dto.password),
      ).toBe(true);

      expect(createArgs.select).toEqual({
        id: true,
        username: true,
        email: true,
        createdAt: true,
      });
    });

    it('deve rejeitar cadastro com email ou username duplicado', async () => {
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        {
          code: 'P2002',
          clientVersion: '6.19.3',
        },
      );

      prismaMock.user.create.mockRejectedValue(prismaError);

      await expect(
        service.register({
          username: 'raquel',
          email: 'raquel@example.com',
          password: 'SenhaSegura123!',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    const password = 'SenhaSegura123!';

    async function mockValidUser() {
      const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
      });

      prismaMock.user.findUnique.mockResolvedValue({
        id: userId,
        username: 'raquel',
        email: 'raquel@example.com',
        passwordHash,
      });
    }

    it('deve criar sessão e gerar tokens para credenciais válidas', async () => {
      await mockValidUser();

      prismaMock.session.create.mockResolvedValue({});

      const result = await service.login({
        email: ' RAQUEL@example.com ',
        password,
      });

      expect(result.accessToken).toBe('new-access-token');

      expect(result.refreshToken).toBeDefined();

      expect(result.user).toEqual({
        id: userId,
        username: 'raquel',
        email: 'raquel@example.com',
      });

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: {
          email: 'raquel@example.com',
        },
      });

      expect(prismaMock.session.create).toHaveBeenCalledTimes(1);

      const sessionData = prismaMock.session.create.mock.calls[0][0].data;

      expect(sessionData.userId).toBe(userId);

      expect(sessionData.refreshTokenHash).toBe(
        hashRefreshToken(result.refreshToken),
      );

      expect(sessionData.refreshTokenHash).not.toBe(result.refreshToken);

      expect(sessionData.expiresAt).toBeInstanceOf(Date);

      expect(jwtMock.signAsync).toHaveBeenCalledWith({
        sub: userId,
        sid: sessionData.id,
      });
    });

    it('deve rejeitar senha incorreta', async () => {
      await mockValidUser();

      await expect(
        service.login({
          email: 'raquel@example.com',
          password: 'senha-errada',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(prismaMock.session.create).not.toHaveBeenCalled();
    });

    it('deve criar sessões diferentes em dois logins', async () => {
      await mockValidUser();

      prismaMock.session.create.mockResolvedValue({});

      const dto = {
        email: 'raquel@example.com',
        password,
      };

      const firstLogin = await service.login(dto);
      const secondLogin = await service.login(dto);

      expect(firstLogin.refreshToken).not.toBe(secondLogin.refreshToken);

      expect(prismaMock.session.create).toHaveBeenCalledTimes(2);

      const firstSession = prismaMock.session.create.mock.calls[0][0].data;

      const secondSession = prismaMock.session.create.mock.calls[1][0].data;

      expect(firstSession.id).not.toBe(secondSession.id);

      expect(firstSession.userId).toBe(userId);
      expect(secondSession.userId).toBe(userId);
    });
  });

  describe('refresh', () => {
    it('renova um refresh token válido', async () => {
      const result = await service.refresh(refreshToken);

      expect(result.accessToken).toBe('new-access-token');

      expect(result.refreshToken).toBeDefined();

      expect(result.refreshToken).not.toBe(refreshToken);

      expect(prismaMock.session.updateMany).toHaveBeenCalledTimes(1);

      expect(jwtMock.signAsync).toHaveBeenCalledWith({
        sub: userId,
        sid: sessionId,
      });
    });

    it('rejeita um refresh token inválido', async () => {
      await expect(service.refresh('token-invalido')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(prismaMock.session.findUnique).not.toHaveBeenCalled();
    });

    it('rejeita uma sessão revogada', async () => {
      prismaMock.session.findUnique.mockResolvedValue({
        id: sessionId,
        userId,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        revokedAt: new Date(),
      });

      await expect(service.refresh(refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(prismaMock.session.updateMany).not.toHaveBeenCalled();
    });

    it('rejeita uma sessão expirada', async () => {
      prismaMock.session.findUnique.mockResolvedValue({
        id: sessionId,
        userId,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() - 1000),
        revokedAt: null,
      });

      await expect(service.refresh(refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(prismaMock.session.updateMany).not.toHaveBeenCalled();
    });

    it('rejeita um refresh token antigo após rotação', async () => {
      prismaMock.session.updateMany.mockResolvedValue({
        count: 0,
      });

      await expect(service.refresh(refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(jwtMock.signAsync).not.toHaveBeenCalled();
    });
  });
});
