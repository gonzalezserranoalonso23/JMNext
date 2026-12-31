import axios from '@/libs/axios'

type PushError = { publicMessage?: string; response?: { data?: { message?: string }; status?: number } }
type PreparedPush = { registration: ServiceWorkerRegistration; publicKey: string; applicationServerKey: Uint8Array }
interface VapidPublicKeyResponse {
  publicKey: string
}

const urlBase64ToUint8Array = (base64String: string) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}

const sameApplicationKey = (subscription: PushSubscription | null | undefined, publicKey: string) => {
  const current = subscription?.options?.applicationServerKey
  if (!current) return true
  const next = urlBase64ToUint8Array(publicKey)
  const bytes = new Uint8Array(current)
  if (bytes.length !== next.length) return false
  return bytes.every((byte, index) => byte === next[index])
}

const keyError = (message: string) => {
  const error = new Error(message)
  error.publicMessage = message
  return error
}

const getVapidPublicKey = async () => {
  try {
    const { data } = await axios.get<VapidPublicKeyResponse>(
      '/api/push/vapid-public-key'
    )
    const publicKey = String(data?.publicKey || '').trim()
    if (urlBase64ToUint8Array(publicKey).length !== 65) {
      throw keyError('La clave pública de notificaciones no es válida')
    }
    return publicKey
  } catch (error) {
    const failure = error as PushError
    if (failure.publicMessage) throw error
    const message = failure.response?.data?.message
    if (failure.response?.status === 503 && message) throw keyError(message)
    throw error
  }
}

const savePushSubscription = async (subscription: PushSubscriptionJSON) => {
  const { data } = await axios.post<void>(
    '/api/push/subscribe',
    subscription
  )
  return data
}

// An iPhone Safari tab has no Notification. The app has to be opened
// from the home-screen icon.
export const needsHomeScreenInstall = () =>
  typeof navigator !== 'undefined' &&
  'standalone' in navigator &&
  navigator.standalone === false &&
  typeof window !== 'undefined' &&
  !('Notification' in window)

let prepared: PreparedPush | null = null
let preparing: Promise<PreparedPush | null> | null = null

// The key and the service worker are ready on load. Safari drops the tap
// if subscribe() waits on the network or on worker registration.
export const preparePush = () => {
  if (prepared) return Promise.resolve(prepared)
  if (!preparing) {
    preparing = (async () => {
      if (!('serviceWorker' in navigator)) return null
      await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      const registration = await navigator.serviceWorker.ready
      const publicKey = await getVapidPublicKey()
      prepared = {
        registration,
        publicKey,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      }
      return prepared
    })().catch((error) => {
      preparing = null
      throw error
    })
  }
  return preparing
}

const pushManagerOf = (registration: ServiceWorkerRegistration | undefined) => {
  if (registration?.pushManager) return registration.pushManager
  if (typeof window !== 'undefined') {
    return (window as Window & { pushManager?: PushManager }).pushManager ?? null
  }
  return null
}

export const subscribeBrowserPush = async () => {
  // Safari drops the tap if there is an await before subscribe(). The key and
  // the service worker were prepared on entry, so this does not wait again.
  if (!prepared) await preparePush()
  const ready = prepared
  const pushManager = pushManagerOf(ready?.registration)
  if (!pushManager || !ready?.applicationServerKey) return null

  const options = {
    userVisibleOnly: true,
    applicationServerKey: ready.applicationServerKey as unknown as ArrayBuffer
  }
  const subscribeOnce = () => pushManager.subscribe(options)

  let subscription: PushSubscription
  try {
    subscription = await subscribeOnce()
  } catch (error) {
    const failure = error as { name?: string; message?: string }
    const unavailable =
      failure.name === 'AbortError' &&
      /push service not available/i.test(failure.message || '')
    if (!unavailable) throw error
    await new Promise((resolve) => setTimeout(resolve, 1000))
    subscription = await subscribeOnce()
  }

  if (subscription && !sameApplicationKey(subscription, ready.publicKey)) {
    await subscription.unsubscribe()
    subscription = await subscribeOnce()
  }

  await savePushSubscription(subscription.toJSON())
  return subscription
}
