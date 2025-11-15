import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as compression from 'compression';

process.env.TZ = 'Asia/Kolkata';

async function bootstrap() {
  // ❌ Removed OLD CORS block
  // ❌ Removed CSP that blocks frontend

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // ✅ Enable CORS properly for Render
  app.enableCors({
    origin: [
      'https://ems-frontend-1as3.onrender.com', // frontend render
      'http://localhost:3000', // local dev
    ],
    methods: 'GET,POST,PUT,DELETE,PATCH',
    allowedHeaders: 'Content-Type, Authorization',
    credentials: true,
  });

  // ✅ Safe security headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // MUST BE OFF for React frontend
      crossOriginResourcePolicy: false,
    }),
  );

  // Remove server header
  app.use((req, res, next) => {
    res.removeHeader('Server');
    next();
  });

  // Compression
  app.use(compression());

  // Disable caching
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    next();
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('TSS Backend')
    .setDescription('REST APIs for TSS Backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('/', app, document);

  const port = process.env.PORT || 3003;
  await app.listen(port);
}

bootstrap();
