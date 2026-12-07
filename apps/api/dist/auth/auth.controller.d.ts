import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import type { Response } from 'express';
import { LoginDto } from './dto/login.dto';
import type { Request } from 'express';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(dto: RegisterDto): Promise<{
        id: string;
        username: string;
        email: string;
        createdAt: Date;
    }>;
    login(dto: LoginDto, response: Response): Promise<{
        user: {
            id: string;
            username: string;
            email: string;
        };
    }>;
    getMe(request: Request & {
        user: {
            id: string;
        };
    }): Promise<{
        id: string;
        username: string;
        email: string;
        createdAt: Date;
    }>;
    logout(request: Request & {
        user: {
            id: string;
            sessionId: string;
        };
    }, response: Response): Promise<void>;
    refresh(request: Request, response: Response): Promise<{
        message: string;
    }>;
}
