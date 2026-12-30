import { useEffect, useRef, useState } from 'react'

const DEV_WORKER_RELOAD_KEY = 'jm-dev-worker-cleanup-reloaded'

// Register the service worker and expose when a new version is waiting.
const useServiceWorkerUpdate = () => {
  const [updateWorker, setUpdateWorker] = useState<ServiceWorker | null>(null)
  const applyingUpdate = useRef(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined
    const sw = navigator.serviceWorker

    if (process.env.NODE_ENV !== 'production') {
      let cancelled = false
      const clearDevelopmentWorker = async () => {
        const workerUrl = new URL('/sw.js', window.location.origin).href
      const isAppWorker = (worker: ServiceWorker | null) => worker?.scriptURL === workerUrl
        const registrations = await sw.getRegistrations()
        const appRegistrations = registrations.filter((registration) =>
          [registration.active, registration.waiting, registration.installing]
            .filter(Boolean)
            .some(isAppWorker)
        )
        const cacheNames = await window.caches.keys()
        const appCaches = cacheNames.filter((name) =>
          name.startsWith('jm-shell-')
        )
        const hasController = isAppWorker(sw.controller)

        if (!appRegistrations.length && !appCaches.length && !hasController) {
          window.sessionStorage.removeItem(DEV_WORKER_RELOAD_KEY)
          return
        }

        await Promise.all(
          appRegistrations.map((registration) => registration.unregister())
        )
        await Promise.all(appCaches.map((name) => window.caches.delete(name)))

        if (
          !cancelled &&
          hasController &&
          window.sessionStorage.getItem(DEV_WORKER_RELOAD_KEY) !== '1'
        ) {
          window.sessionStorage.setItem(DEV_WORKER_RELOAD_KEY, '1')
          window.location.reload()
        } else if (!hasController) {
          window.sessionStorage.removeItem(DEV_WORKER_RELOAD_KEY)
        }
      }

      void clearDevelopmentWorker().catch((error) => {
        console.error('[PWA] No se pudo limpiar el service worker de desarrollo.', error)
      })
      return () => {
        cancelled = true
      }
    }

    let reloading = false
    const onControllerChange = () => {
      if (!applyingUpdate.current || reloading) return
      reloading = true
      window.location.reload()
    }
    // Reload only when a service worker was already there, not on the first install.
    const hadController = Boolean(sw.controller)
    if (hadController) {
      sw.addEventListener('controllerchange', onControllerChange)
    }

    let registration: ServiceWorkerRegistration | undefined
    let installingWorker: ServiceWorker | null | undefined
    let onWorkerStateChange: (() => void) | undefined
    const onUpdateFound = () => {
      installingWorker = registration?.installing
      if (!installingWorker) return
      onWorkerStateChange = () => {
        if (!installingWorker) return
        if (installingWorker.state === 'installed' && sw.controller) {
          setUpdateWorker(installingWorker)
        }
      }
      installingWorker.addEventListener('statechange', onWorkerStateChange)
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') registration?.update()
    }

    sw.register('/sw.js')
      .then((reg) => {
        registration = reg
        if (reg.waiting && hadController) setUpdateWorker(reg.waiting)
        reg.addEventListener('updatefound', onUpdateFound)
        document.addEventListener('visibilitychange', onVisible)
      })
      .catch((error) => {
        console.error('[PWA] No se pudo registrar el service worker.', error)
      })

    return () => {
      sw.removeEventListener('controllerchange', onControllerChange)
      document.removeEventListener('visibilitychange', onVisible)
      registration?.removeEventListener('updatefound', onUpdateFound)
      if (installingWorker && onWorkerStateChange) {
        installingWorker.removeEventListener('statechange', onWorkerStateChange)
      }
      setUpdateWorker(null)
    }
  }, [])

  const applyUpdate = () => {
    if (!updateWorker) return
    applyingUpdate.current = true
    updateWorker.postMessage({ type: 'SKIP_WAITING' })
  }

  return { updateAvailable: Boolean(updateWorker), applyUpdate }
}

export default useServiceWorkerUpdate
