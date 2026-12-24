import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // duplicate: same method + same path -> app fails to start
    // shadow: earlier route (e.g. /:id) swallows requests meant for a later one -> warning in logs
    routeConflictPolicy: { duplicate: 'error', shadow: 'warn' },
  });
  app.useGlobalPipes(new ValidationPipe);
  // Lets OnModuleDestroy hooks run on Ctrl+C / SIGTERM (DatabaseService closes the pool)
  app.enableShutdownHooks();
  await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'));
}
await bootstrap();
