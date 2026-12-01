import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

export function parseCorsOrigin(raw?: string): string | string[] {
  if (!raw?.trim()) {
    return '*';
  }

  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0 || origins.includes('*')) {
    return '*';
  }

  return origins.length === 1 ? origins[0] : origins;
}

const STORE_SITE_ORIGIN = 'https://gean-bebidas.pages.dev';

// The published site works even if CORS_ORIGIN does not list it
export function resolveCorsOrigin(raw?: string): string | string[] {
  const configured = parseCorsOrigin(raw);
  if (configured === '*') return configured;
  return [...new Set([configured, STORE_SITE_ORIGIN].flat())];
}

// Global configuration shared by the real app (main.ts) and the e2e tests
export function setupApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  const httpServer = app.getHttpAdapter().getInstance() as {
    set?: (key: string, value: unknown) => void;
  };

  // Respect X-Forwarded-For behind Render/Railway reverse proxies so rate limiting tracks real clients
  httpServer.set?.('trust proxy', 1);

  // CSP disabled so Swagger UI (/docs) works while keeping all other Helmet security headers
  app.use(helmet({ contentSecurityPolicy: false }));
  app.enableCors({ origin: resolveCorsOrigin(config.get<string>('CORS_ORIGIN')) });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
}
