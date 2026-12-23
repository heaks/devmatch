import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // duplicate: same method + same path -> app fails to start
    // shadow: earlier route (e.g. /:id) swallows requests meant for a later one -> warning in logs
    routeConflictPolicy: { duplicate: 'error', shadow: 'warn' },
  });
  app.useGlobalPipes(new ValidationPipe);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
