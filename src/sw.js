/// Service worker di NotebOpus: uso offline, condivisione di file dal telefono.
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'

const SHARE_CACHE = 'notebopus-share'

// 1) Condivisione: "Condividi → NotebOpus" su Android invia i file qui (POST).
//    Li parcheggiamo in una cache e apriamo l'app, che li importa.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'POST' || !url.pathname.endsWith('/share-target')) return
  event.respondWith((async () => {
    try {
      const form = await event.request.formData()
      const files = form.getAll('files').filter((f) => typeof f !== 'string')
      const cache = await caches.open(SHARE_CACHE)
      await Promise.all(files.map((f, i) =>
        cache.put(new URL(`shared/${Date.now()}-${i}?name=${encodeURIComponent(f.name || 'condiviso.claudemd')}`, self.registration.scope).href, new Response(f))))
      return Response.redirect(new URL('./?shared=1', self.registration.scope).href, 303)
    } catch {
      return Response.redirect(new URL('./', self.registration.scope).href, 303)
    }
  })())
})

// 2) Tutta l'app (JS, CSS, font, diagrammi) resta disponibile offline.
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

// 3) Aggiornamenti: la nuova versione si attiva quando l'utente lo chiede.
self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting()
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
