import { useEffect, useRef, useState } from 'react'

// Register the service worker and expose when a new version is waiting.
const useServiceWorkerUpdate = () => {
  const [updateWorker, setUpdateWorker] = useState(null)
  const applyingUpdate = useRef(false)

  useEffect(() => {
    if (
      !('serviceWorker' in navigator) ||
      process.env.NODE_ENV !== 'production'
    )
      return undefined

    const sw = navigator.serviceWorker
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

    let registration
    let installingWorker
    let onWorkerStateChange
    const onUpdateFound = () => {
      installingWorker = registration?.installing
      if (!installingWorker) return
      onWorkerStateChange = () => {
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
