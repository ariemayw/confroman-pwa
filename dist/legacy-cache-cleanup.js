// Cleans up legacy non-Workbox caches left behind by earlier single-file PWA builds
// on the same origin (e.g., localhost:4173) and refreshes tabs stuck on stale HTML.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const legacyKeys = keys.filter((k) => !k.startsWith('workbox-'));
      if (legacyKeys.length > 0) {
        await Promise.all(legacyKeys.map((k) => caches.delete(k)));
        await self.clients.claim();
        const windowClients = await self.clients.matchAll({ type: 'window' });
        for (const client of windowClients) {
          client.navigate(client.url);
        }
      }
    })()
  );
});
