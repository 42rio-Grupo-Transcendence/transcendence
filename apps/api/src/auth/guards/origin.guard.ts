import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    // Requisições de leitura não precisam desta validação.
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      return true;
    }

    const origin = request.headers.origin;

    const allowedOrigin = process.env.FRONTEND_ORIGIN;

    if (!allowedOrigin) {
      throw new Error('FRONTEND_ORIGIN is not configured');
    }

    // Permite requisições sem Origin apenas quando
    // comprovadamente não são cross-site.
    if (!origin) {
      const fetchSite = request.headers['sec-fetch-site'];

      if (fetchSite === 'same-origin' || fetchSite === 'none') {
        return true;
      }

      throw new ForbiddenException('Origin required');
    }

    if (origin !== allowedOrigin) {
      throw new ForbiddenException('Origin not allowed');
    }

    return true;
  }
}
