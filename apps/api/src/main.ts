import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { json } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.enableCors(); // Essential for Next.js to talk to NestJS
  app.use(json({ limit: '10mb' })); // Allow large image payloads
  
  const jwtSecret = process.env.SUPABASE_JWT_SECRET;
  console.log('✅ BACKEND STARTUP: JWT Secret loaded?', !!jwtSecret, jwtSecret ? '(Starts with: ' + jwtSecret.substring(0, 5) + '...)' : '');

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
