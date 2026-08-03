import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module';

let cachedServer: any;

async function bootstrap() {
  if (!cachedServer) {
    const express = require('express');
    const expressApp = express();
    const nestApp = await NestFactory.create(AppModule, new ExpressAdapter(expressApp), { abortOnError: false });
    nestApp.enableCors();
    await nestApp.init();
    cachedServer = expressApp;
  }
  return cachedServer;
}

export default async function handler(req: any, res: any) {
  try {
    const server = await bootstrap();
    if (server) {
      server(req, res);
    }
  } catch (error: any) {
    console.error('CRITICAL VERCEL BOOT ERROR:', error);
    console.error('Stack Trace:', error?.stack);
    res.status(500).json({
      message: 'Internal Server Error during Boot',
      error: error?.message || 'Unknown error'
    });
  }
}

