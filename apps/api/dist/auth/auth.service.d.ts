import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    constructor(prisma: PrismaService, jwtService: JwtService);
    register(dto: RegisterDto): Promise<{
        id: string;
        username: string;
        email: string;
        createdAt: Date;
    }>;
    validateCredentials(dto: LoginDto): Promise<{
        id: string;
        username: string;
        email: string;
    }>;
    login(dto: LoginDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            username: string;
            email: string;
        };
    }>;
    getProfile(userId: string): Promise<{
        id: string;
        username: string;
        email: string;
        createdAt: Date;
    }>;
    revokeSession(sessionId: string): Promise<void>;
    refresh(refreshToken: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
}
