/**
 * Web push subscriptions. Base: /api/push (token)
 *
 * GET    /vapid-public-key
 * POST   /subscribe    { endpoint, keys: { p256dh, auth }, expirationTime }
 * DELETE /subscribe    { endpoint }
 */
import PushSubscription from '../models/pushNotifications.model'
import { readVapidKeys } from '../utils/webPush'
import { logError } from '../utils/logError'
import type { ApiResponse, NativeRequest, RequestBody } from '../types'

export const getVapidKey = (_req: NativeRequest, res: ApiResponse) => {
  const keys = readVapidKeys()
  if (!keys.valid) {
    return res.status(503).json({
      message: 'La clave de notificaciones no está configurada'
    })
  }

  return res.status(200).json({ publicKey: keys.publicKey })
}

export const subscribePush = async (req: NativeRequest, res: ApiResponse) => {
  const { endpoint, keys, expirationTime } = req.body as {
    endpoint?: unknown
    keys?: { p256dh?: unknown; auth?: unknown }
    expirationTime?: unknown
  }
  const endpointValue = typeof endpoint === 'string' ? endpoint : ''

  let endpointUrl
  try {
    endpointUrl = new URL(endpointValue)
  } catch {
    endpointUrl = null
  }

  if (
    !endpointUrl ||
    endpointUrl.protocol !== 'https:' ||
    endpointUrl.username || endpointUrl.password || endpointUrl.port ||
    endpointValue.length > 2048 ||
    typeof keys?.p256dh !== 'string' ||
    typeof keys?.auth !== 'string' ||
    keys.p256dh.length > 512 ||
    keys.auth.length > 512
  ) {
    return res.status(400).json({
      message: 'Se requiere endpoint y keys (p256dh, auth)'
    })
  }

  try {
    const existing = await PushSubscription.exists({ endpoint: endpointValue })
    if (!existing && (await PushSubscription.countDocuments({ user: req.userId })) >= 10) {
      return res.status(429).json({
        message: 'Este usuario ya tiene el máximo de dispositivos registrados'
      })
    }
    const subscription = await PushSubscription.findOneAndUpdate(
      { endpoint: endpointValue },
      {
        user: req.userId,
        endpoint: endpointValue,
        keys: { p256dh: keys.p256dh, auth: keys.auth },
        expirationTime: expirationTime || null
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    )

    return res.status(201).json({
      id: subscription._id,
      endpoint: subscription.endpoint
    })
  } catch (error) {
    logError('push.subscribe', error)
    return res.status(500).json({
      message: 'No se pudo guardar la suscripción'
    })
  }
}

export const unsubscribePush = async (req: NativeRequest, res: ApiResponse) => {
  const { endpoint } = req.body as { endpoint?: unknown }
  const filter: RequestBody = { user: req.userId }
  if (endpoint) filter.endpoint = endpoint

  try {
    await PushSubscription.deleteMany(filter)
    return res.status(200).json({ message: 'Suscripción eliminada' })
  } catch (error) {
    logError('push.unsubscribe', error)
    return res.status(500).json({
      message: 'No se pudo eliminar la suscripción'
    })
  }
}
