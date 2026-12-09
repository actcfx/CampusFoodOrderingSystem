// FR-03, FR-24, NFR-01 | UML: Ordering System in sequence-order.
// FR-08 | AT-13, AT-38.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json', { limit: '8mb' });
  app.enableCors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true });
  app.setGlobalPrefix('api');
  await app.listen(3000, '127.0.0.1');
}

void bootstrap();
