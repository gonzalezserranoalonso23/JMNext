/* global self, caches */

const CACHE = 'jm-shell-v10'

const fetchWithDeadline = (request, ms) => {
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
  '/icon-192.png?v=2',
  '/icon-512.png?v=2',
  '/icon-maskable-192.png?v=2',
  '/icon-maskable-512.png?v=2'
]
const SHELL_PATHS = new Set(
  SHELL.map((path) => new URL(path, self.location.origin).pathname)
)

self.addEventListener('install', (event) => {
  self.skipWaiting()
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
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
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
      fetchWithDeadline(request, 4000)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put('/index.html', copy))
          }
          return response
        })
        .catch(async () => {
          return (
            (await caches.match('/index.html')) || caches.match('/offline.html')
          )
        })
    )
    return
  }

  if (SHELL_PATHS.has(url.pathname)) {
    event.respondWith(
      caches
        .match(request)
        .then((cached) => cached || fetchWithDeadline(request, 4000))
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetchWithDeadline(request, 4000).then((response) => {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
            return response
          })
      )
    )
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
