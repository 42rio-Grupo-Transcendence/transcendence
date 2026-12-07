"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const argon2 = __importStar(require("argon2"));
const prisma_service_1 = require("../prisma/prisma.service");
const common_2 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const refresh_token_util_1 = require("./refresh-token.util");
const node_crypto_1 = require("node:crypto");
const node_crypto_2 = require("node:crypto");
let AuthService = class AuthService {
    prisma;
    jwtService;
    constructor(prisma, jwtService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
    }
    async register(dto) {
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
        }
        catch (error) {
            if (error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002') {
                throw new common_1.ConflictException('Username or email already exists');
            }
            throw error;
        }
    }
    async validateCredentials(dto) {
        const email = dto.email.trim().toLowerCase();
        const user = await this.prisma.user.findUnique({
            where: { email },
        });
        if (!user) {
            throw new common_2.UnauthorizedException('Invalid credentials');
        }
        const isPasswordValid = await argon2.verify(user.passwordHash, dto.password);
        if (!isPasswordValid) {
            throw new common_2.UnauthorizedException('Invalid credentials');
        }
        return {
            id: user.id,
            username: user.username,
            email: user.email,
        };
    }
    async login(dto) {
        const user = await this.validateCredentials(dto);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const sessionId = (0, node_crypto_1.randomUUID)();
        const refreshToken = (0, refresh_token_util_1.generateRefreshToken)(sessionId);
        await this.prisma.session.create({
            data: {
                id: sessionId,
                userId: user.id,
                refreshTokenHash: (0, refresh_token_util_1.hashRefreshToken)(refreshToken),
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
    async getProfile(userId) {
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
            throw new common_2.UnauthorizedException();
        }
        return user;
    }
    async revokeSession(sessionId) {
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
    async refresh(refreshToken) {
        const parts = refreshToken.split('.');
        if (parts.length !== 2 || !parts[0] || !/^[a-f0-9]{64}$/.test(parts[1])) {
            throw new common_2.UnauthorizedException('Invalid refresh token');
        }
        const sessionId = parts[0];
        const session = await this.prisma.session.findUnique({
            where: { id: sessionId },
        });
        if (!session ||
            session.revokedAt !== null ||
            session.expiresAt <= new Date()) {
            throw new common_2.UnauthorizedException('Invalid refresh token');
        }
        const receivedHash = Buffer.from((0, refresh_token_util_1.hashRefreshToken)(refreshToken), 'hex');
        const storedHash = Buffer.from(session.refreshTokenHash, 'hex');
        if (receivedHash.length !== storedHash.length ||
            !(0, node_crypto_2.timingSafeEqual)(receivedHash, storedHash)) {
            throw new common_2.UnauthorizedException('Invalid refresh token');
        }
        const newRefreshToken = (0, refresh_token_util_1.generateRefreshToken)(session.id);
        const newHash = (0, refresh_token_util_1.hashRefreshToken)(newRefreshToken);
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
            throw new common_2.UnauthorizedException('Invalid refresh token');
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
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService])
], AuthService);
//# sourceMappingURL=auth.service.js.map