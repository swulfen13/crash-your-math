// Filled in by dev/offline.ts after every build.
const APP = 'app-__VERSION__'
const OCR = 'ocr-1'
/** The folder the app lives in. On GitHub Pages it is not the root. */
const HOME = new URL('./', self.location).pathname
const FILES = ['__FILES__']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => /^(app|ocr)-/.test(n) && n !== APP && n !== OCR).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

const keep = async (name, request) => {
  const known = await caches.match(request)
  if (known) return known
  const fresh = await fetch(request)
  if (fresh.ok) (await caches.open(name)).put(request, fresh.clone())
  return fresh
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  // Reading with AI always needs the server.
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith(`${HOME}api/`)) return
  if (request.mode === 'navigate') event.respondWith(fetch(request).catch(() => caches.match(HOME)))
  else event.respondWith(keep(url.pathname.startsWith(`${HOME}ocr/`) ? OCR : APP, request))
})
