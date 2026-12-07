import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { LoggerService } from '@nestjs/common';

class JsonLogger implements LoggerService {
  private write(level: string, message: unknown, context?: string) {
    console.log(
      JSON.stringify({
        level,
        message: typeof message === 'string' ? message : String(message),
        context,
        ts: new Date().toISOString(),
      }),
    );
  }
  log(message: unknown, context?: string) {
    this.write('info', message, context);
  }
  error(message: unknown, ...optional: unknown[]) {
    const context =
      typeof optional[optional.length - 1] === 'string'
        ? (optional[optional.length - 1] as string)
        : undefined;
    this.write('error', message, context);
  }
  warn(message: unknown, context?: string) {
    this.write('warn', message, context);
  }
}

async function bootstrap() {
  const isProd = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(AppModule, {
    logger: isProd ? new JsonLogger() : ['error', 'warn', 'log'],
  });

  app.setGlobalPrefix('api');

  // Configura a leitura dos cookies
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
