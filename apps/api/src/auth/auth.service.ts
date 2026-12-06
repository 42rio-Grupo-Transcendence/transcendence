import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';

import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { UnauthorizedException } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import { generateRefreshToken, hashRefreshToken } from './refresh-token.util';
import { randomUUID } from 'node:crypto';
import { timingSafeEqual } from 'node:crypto';
import type { AuthUser } from '@commonroom/contracts';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    try {
      return await this.prisma.user.create({
        data: {
          username: dto.username,
          email: dto.email.trim().toLowerCase(),
          passwordHash,
        },
        select: {
          id: true,
          username: true,
          email: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Username or email already exists');
      }

      throw error;
    }
  }

  async validateCredentials(dto: LoginDto): Promise<AuthUser> {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.validateCredentials(dto);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Cria a sessão e gera seu ID.
    const sessionId = randomUUID();

    // Gera o token usando o ID da sessão.
    const refreshToken = generateRefreshToken(sessionId);

    // Armazena somente o hash do token.
    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt,
      },
    });

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      sid: sessionId,
    });

    return {
      accessToken,
      refreshToken,
      user,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        id: sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async refresh(refreshToken: string) {
    // O token precisa ter o formato sessionId.secret.
    const parts = refreshToken.split('.');

    if (parts.length !== 2 || !parts[0] || !/^[a-f0-9]{64}$/.test(parts[1])) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const sessionId = parts[0];

    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date()
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Compara o hash recebido com o hash armazenado.
    const receivedHash = Buffer.from(hashRefreshToken(refreshToken), 'hex');

    const storedHash = Buffer.from(session.refreshTokenHash, 'hex');

    if (
      receivedHash.length !== storedHash.length ||
      !timingSafeEqual(receivedHash, storedHash)
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Gera um novo refresh token para a mesma sessão.
    const newRefreshToken = generateRefreshToken(session.id);
    const newHash = hashRefreshToken(newRefreshToken);

    // Atualização condicional: apenas um refresh concorrente
    // pode consumir o token anterior.
    const updated = await this.prisma.session.updateMany({
      where: {
        id: session.id,
        refreshTokenHash: session.refreshTokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        refreshTokenHash: newHash,
      },
    });

    if (updated.count !== 1) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: session.userId,
      sid: session.id,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }
}
