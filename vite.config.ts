import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * In `vite` dev mode, any previously registered Service Worker on the same port
 * (e.g. from an earlier single-file HTML PWA on localhost:4173) will intercept `/`
 * and serve stale cached HTML unless `/sw.js` responds with valid JavaScript that
 * clears old caches and unregisters itself.
 */
function devServiceWorkerCleanup(): Plugin {
  const cleanupSwScript = `
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const client of clients) {
      client.navigate(client.url);
    }
  })());
});
`.trim();

  return {
    name: 'dev-sw-cleanup',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url === '/sw.js' || url === '/service-worker.js') {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.statusCode = 200;
          res.end(cleanupSwScript);
          return;
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [
    devServiceWorkerCleanup(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Confroman — Confrontation Analysis Workspace',
        short_name: 'Confroman',
        description: 'Confroman by ariemay.com - For MBA study purpose. Drama Theory II, Options Board, Tug of War, SQLite WASM, and PDF Reports.',
        theme_color: '#0D1427',
        background_color: '#0D1427',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/icons/favicon-64.png',
            sizes: '64x64',
            type: 'image/png'
          },
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm}'],
        globIgnores: ['**/logo-1024.png'],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        importScripts: ['legacy-cache-cleanup.js']
      }
    })
  ],
  optimizeDeps: {
    exclude: ['sql.js']
  }
});
