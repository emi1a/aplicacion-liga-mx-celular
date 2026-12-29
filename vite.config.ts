import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  root: 'client',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'fonts/*.woff2'],
      manifest: {
        id: '/',
        name: 'Liga MX en tu celular',
        short_name: 'Liga MX',
        description: 'Partidos en vivo, alineaciones y tabla de la Liga MX, con letra grande.',
        lang: 'es-MX',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#123d29',
        background_color: '#f8fafc',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
        // Los datos de /api nunca se guardan: un marcador viejo engaña más que un aviso de "sin conexión".
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname.endsWith('espncdn.com') || url.hostname === 'media.api-sports.io',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'escudos',
              expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 3600 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: { outDir: '../dist/client', emptyOutDir: true },
  test: { root: '.', include: ['tests/**/*.test.ts'] },
});
