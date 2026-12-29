import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import express from 'express';
import { createApp } from './app.ts';
import { TtlCache } from './cache.ts';
import { ApiFootballProvider } from './providers/api-football.ts';
import { EspnProvider } from './providers/espn.ts';
import { FallbackProvider } from './providers/fallback.ts';
import type { MatchProvider } from './providers/provider.ts';

if (existsSync('.env')) process.loadEnvFile('.env');

const port = Number(process.env['PORT']) || 3000;
const apiFootballKey = process.env['API_FOOTBALL_KEY']?.trim();

function createProvider(): MatchProvider {
  const cache = new TtlCache();
  const espn = new EspnProvider(cache);
  if (!apiFootballKey) return espn;
  const preferApiFootball = process.env['MATCH_PROVIDER'] === 'api-football';
  return new FallbackProvider(espn, new ApiFootballProvider(cache, apiFootballKey), preferApiFootball);
}

const app = createApp(createProvider());
const server = createServer(app);

// Compilado (dist/server/…) sirve los archivos ya construidos; en desarrollo usa Vite.
if (import.meta.url.endsWith('.js')) {
  const client = resolve(import.meta.dirname, '../../client');
  app.use('/assets', express.static(`${client}/assets`, { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(client, { setHeaders: (response) => response.setHeader('Cache-Control', 'no-cache') }));
} else {
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({ server: { middlewareMode: true, hmr: { server } } });
  app.use(vite.middlewares);
}

server.listen(port, '0.0.0.0', () => {
  console.log(`\nLiga MX lista:\n  En esta computadora: http://localhost:${port}`);
  for (const address of Object.values(networkInterfaces()).flat()) {
    if (address?.family === 'IPv4' && !address.internal) console.log(`  En tu celular (mismo Wi-Fi): http://${address.address}:${port}`);
  }
});
