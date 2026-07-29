import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors(); // Allow Next.js frontend to talk to it
  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
