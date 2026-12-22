import PushSubscription from '../models/pushNotifications.model'
import { sendPushNotification } from './webPush'
import { logError } from './logError'

const staleStatus = new Set([401, 403, 404, 410])

export const sendPushToUser = async (userId, payload) => {
  if (!userId) return { sent: 0, stale: 0, failed: 0 }

  const subscriptions = await PushSubscription.find({
    user: String(userId)
  }).lean()
  if (subscriptions.length === 0) return { sent: 0, stale: 0, failed: 0 }

  const results = await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendPushNotification(
          {
            endpoint: subscription.endpoint,
            keys: subscription.keys
          },
          payload
        )
        return 'sent'
      } catch (error) {
        if (staleStatus.has(error.statusCode)) {
          await PushSubscription.deleteOne({ _id: subscription._id })
          return 'stale'
        }
        logError('push.delivery', error)
        return 'failed'
      }
    })
  )

  return results.reduce(
    (summary, result) => ({ ...summary, [result]: summary[result] + 1 }),
    { sent: 0, stale: 0, failed: 0 }
  )
}
