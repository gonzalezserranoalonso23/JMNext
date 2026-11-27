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
    const onVisible = () => {
      if (document.visibilityState === 'visible') registration?.update()
    }

    sw.register('/sw.js')
      .then((reg) => {
        registration = reg
        if (reg.waiting && hadController) setUpdateWorker(reg.waiting)
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && sw.controller) {
              setUpdateWorker(worker)
            }
          })
        })
        document.addEventListener('visibilitychange', onVisible)
      })
      .catch(() => {})

    return () => {
      sw.removeEventListener('controllerchange', onControllerChange)
      document.removeEventListener('visibilitychange', onVisible)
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
