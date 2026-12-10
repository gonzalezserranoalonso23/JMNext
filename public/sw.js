/* global self, caches */

const CACHE = 'jm-shell-v13'
const CACHE_PREFIX = 'jm-shell-'
const FETCH_TIMEOUT_MS = 5_000

const fetchWithDeadline = (request, ms = FETCH_TIMEOUT_MS) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  return fetch(request, { signal: controller.signal }).finally(() =>
    clearTimeout(timer)
  )
}
const SHELL = [
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/logo.svg',
  '/icon-192.png?v=2',
  '/icon-512.png?v=2',
  '/icon-maskable-192.png?v=2',
  '/icon-maskable-512.png?v=2'
]
const SHELL_PATHS = new Set(
  SHELL.map((path) => new URL(path, self.location.origin).pathname)
)

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)))
})

// La nueva versión espera a que el usuario acepte la actualización.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  // Solo se cachea el mismo origen; la API (otro dominio) nunca pasa por el caché.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetchWithDeadline(request)
        // Authenticated Next HTML must not be stored in a shared cache: it can
        // contain session props and user-specific dehydrated data.
        .then((response) => response)
        .catch(async () => {
          return caches.match('/offline.html')
        })
    )
    return
  }

  if (SHELL_PATHS.has(url.pathname)) {
    event.respondWith(
      caches
        .match(request)
        .then((cached) => cached || fetchWithDeadline(request))
    )
    return
  }

  // Next serves production JavaScript and CSS from /_next/static/.
  // Hashed filenames make cache-first safe across deployments.
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/assets/')
  ) {
    const cachedResponse = caches.match(request)
    let networkResponse
    const fetchNetwork = () => {
      if (!networkResponse) networkResponse = fetchWithDeadline(request)
      return networkResponse
    }
    const cacheAsset = cachedResponse.then((cached) => {
      if (cached) return undefined
      return fetchNetwork().then((response) => {
        if (!response.ok || response.type !== 'basic') return undefined
        return caches
          .open(CACHE)
          .then((cache) => cache.put(request, response.clone()))
      })
    })

    event.waitUntil(
      cacheAsset.catch((error) => {
        console.warn('[PWA] No se pudo guardar un recurso estático.', error)
      })
    )
    event.respondWith(cachedResponse.then((cached) => cached || fetchNetwork()))
  }
})

self.addEventListener('push', (event) => {
  let payload = {
    title: 'JM Panel',
    body: 'Tienes una nueva notificación',
    url: '/todolist'
  }

  try {
    if (event.data) payload = { ...payload, ...event.data.json() }
  } catch {
    if (event.data) payload.body = event.data.text()
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || '/icon-192.png?v=2',
      badge: '/icon-192.png?v=2',
      tag: payload.tag || 'jm-push',
      data: { url: payload.url || '/todolist' }
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = new URL(
    event.notification.data?.url || '/todolist',
    self.location.origin
  ).href

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        const openClient = clients.find((client) =>
          client.url.startsWith(self.location.origin)
        )
        if (openClient) {
          openClient.focus()
          if ('navigate' in openClient) return openClient.navigate(targetUrl)
          return undefined
        }
        return self.clients.openWindow(targetUrl)
      })
  )
})
