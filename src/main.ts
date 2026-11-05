import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

const DEV_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
];

// Origen del frontend desplegado en Vercel. Se usa solo si CORS_ORIGINS no está
// definido en producción, para que el deploy funcione sin configuración extra.
const PROD_FALLBACK_ORIGINS = ['https://tortilleria-la-abuelita.vercel.app'];

/**
 * Parsea CORS_ORIGINS ("https://a.com, https://*.vercel.app") y normaliza cada
 * entrada quitando espacios y la barra final (los navegadores nunca envían la
 * barra final en el header Origin).
 */
function parseOrigins(raw?: string): string[] {
  return (raw ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/** Compara un Origin contra la lista, soportando comodines tipo https://*.vercel.app */
function originMatches(origin: string, patterns: string[]): boolean {
  const normalized = origin.replace(/\/+$/, '');
  return patterns.some((pattern) => {
    if (pattern === '*') return true;
    if (!pattern.includes('*')) return pattern === normalized;
    const regex = new RegExp(
      `^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`,
    );
    return regex.test(normalized);
  });
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const isProd = process.env.NODE_ENV === 'production';

  // Render terminates TLS at its proxy; trust the first proxy hop so rate
  // limiting and logs see the real client IP instead of the proxy address.
  app.set('trust proxy', 1);
  app.enableShutdownHooks();

  app.use(helmet({ contentSecurityPolicy: isProd }));
  const configuredOrigins = parseOrigins(process.env.CORS_ORIGINS);
  const origins = configuredOrigins.length
    ? configuredOrigins
    : isProd
      ? PROD_FALLBACK_ORIGINS
      : DEV_ORIGINS;

  if (isProd && configuredOrigins.length === 0) {
    Logger.warn(
      `CORS_ORIGINS no está definido; se permite por defecto: ${PROD_FALLBACK_ORIGINS.join(', ')}`,
      'Bootstrap',
    );
  }

  app.enableCors({
    origin: isProd
      ? (requestOrigin, callback) => {
          // Sin Origin: health checks, curl y llamadas server-to-server.
          if (!requestOrigin || originMatches(requestOrigin, origins)) {
            return callback(null, true);
          }
          Logger.warn(`Origen bloqueado por CORS: ${requestOrigin}`, 'Bootstrap');
          return callback(null, false);
        }
      : true,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  // Respuesta unificada { message, ...datos } vía @ResponseMessage()
  const reflector = app.get(Reflector);
  app.useGlobalInterceptors(new TransformInterceptor(reflector));
  app.useGlobalFilters(new HttpExceptionFilter());

  const port = parseInt(process.env.PORT ?? '4002', 10);

  if (!isProd) {
    const doc = new DocumentBuilder()
      .setTitle('Tortillería La Abuelita API')
      .setVersion('0.1.0')
      .setContact('Tortilleria La Abuelita', 'http://localhost:5002', 'soporte@capitalflow.local')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, doc);
    SwaggerModule.setup('api/docs', app, document, {
      customSiteTitle: 'Tortilleria API — Docs',
      swaggerOptions: { persistAuthorization: true, tagsSorter: 'alpha', operationsSorter: 'alpha' },
    });
  }

  await app.listen(port, '0.0.0.0');
  Logger.log(`API lista en http://localhost:${port}/api${isProd ? '' : ' (docs en /api/docs)'}`, 'Bootstrap');
  Logger.log(`CORS origins: ${isProd ? origins.join(', ') : '(dev: se refleja cualquier origen)'}`, 'Bootstrap');
}
bootstrap();
