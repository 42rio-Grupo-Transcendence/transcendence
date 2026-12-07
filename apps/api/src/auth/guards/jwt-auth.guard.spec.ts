import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  const userId = 'user-123';
  const sessionId = 'session-123';
  const accessToken = 'valid-access-token';

  const jwtMock = {
    verifyAsync: jest.fn(),
  };

  const prismaMock = {
    session: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    guard = new JwtAuthGuard(
      jwtMock as unknown as JwtService,
      prismaMock as unknown as PrismaService,
    );

    jwtMock.verifyAsync.mockResolvedValue({
      sub: userId,
      sid: sessionId,
    });

    prismaMock.session.findUnique.mockResolvedValue({
      id: sessionId,
      userId,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
  });

  function createContext(token?: string): {
    context: ExecutionContext;
    request: {
      cookies: Record<string, string>;
      user?: {
        id: string;
        sessionId: string;
      };
    };
  } {
    const cookies: Record<string, string> = {};
    if (token) {
      cookies.access_token = token;
    }

    const request = {
      cookies,
      user: undefined as
        | {
            id: string;
            sessionId: string;
          }
        | undefined,
    };

    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext;

    return { context, request };
  }

  it('permite acesso com token e sessão válidos', async () => {
    const { context, request } = createContext(accessToken);

    const result = await guard.canActivate(context);

    expect(result).toBe(true);

    expect(request.user).toEqual({
      id: userId,
      sessionId,
    });

    expect(jwtMock.verifyAsync).toHaveBeenCalledWith(accessToken);

    expect(prismaMock.session.findUnique).toHaveBeenCalledWith({
      where: { id: sessionId },
    });
  });

  it('rejeita requisição sem access token', async () => {
    const { context } = createContext();

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(jwtMock.verifyAsync).not.toHaveBeenCalled();
  });

  it('rejeita JWT inválido ou expirado', async () => {
    jwtMock.verifyAsync.mockRejectedValue(new Error('Invalid token'));

    const { context } = createContext(accessToken);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(prismaMock.session.findUnique).not.toHaveBeenCalled();
  });

  it('rejeita JWT sem identificador de usuário', async () => {
    jwtMock.verifyAsync.mockResolvedValue({
      sid: sessionId,
    });

    const { context } = createContext(accessToken);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita sessão inexistente', async () => {
    prismaMock.session.findUnique.mockResolvedValue(null);

    const { context } = createContext(accessToken);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita sessão pertencente a outro usuário', async () => {
    prismaMock.session.findUnique.mockResolvedValue({
      id: sessionId,
      userId: 'outro-usuario',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const { context } = createContext(accessToken);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita sessão revogada', async () => {
    prismaMock.session.findUnique.mockResolvedValue({
      id: sessionId,
      userId,
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const { context } = createContext(accessToken);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita sessão expirada', async () => {
    prismaMock.session.findUnique.mockResolvedValue({
      id: sessionId,
      userId,
      revokedAt: null,
      expiresAt: new Date(Date.now() - 1000),
    });

    const { context } = createContext(accessToken);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
