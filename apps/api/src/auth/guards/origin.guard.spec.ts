import { ExecutionContext, ForbiddenException } from '@nestjs/common';

import { OriginGuard } from './origin.guard';

describe('OriginGuard', () => {
  let guard: OriginGuard;

  const originalFrontendOrigin = process.env.FRONTEND_ORIGIN;

  beforeEach(() => {
    guard = new OriginGuard();

    process.env.FRONTEND_ORIGIN = 'http://localhost:5173';
  });

  afterAll(() => {
    if (originalFrontendOrigin === undefined) {
      delete process.env.FRONTEND_ORIGIN;
    } else {
      process.env.FRONTEND_ORIGIN = originalFrontendOrigin;
    }
  });

  function createContext(
    method: string,
    origin?: string,
    fetchSite?: string,
  ): ExecutionContext {
    const request = {
      method,
      headers: {
        ...(origin ? { origin } : {}),
        ...(fetchSite ? { 'sec-fetch-site': fetchSite } : {}),
      },
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext;
  }

  it('permite requisições GET sem Origin', () => {
    const context = createContext('GET');

    expect(guard.canActivate(context)).toBe(true);
  });

  it('permite POST com Origin autorizado', () => {
    const context = createContext('POST', 'http://localhost:5173');

    expect(guard.canActivate(context)).toBe(true);
  });

  it('bloqueia POST com Origin não autorizado', () => {
    const context = createContext('POST', 'https://site-malicioso.example');

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('bloqueia POST sem Origin e sem contexto confiável', () => {
    const context = createContext('POST');

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
