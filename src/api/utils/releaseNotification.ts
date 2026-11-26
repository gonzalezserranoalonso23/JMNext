import PushSubscription from '../models/pushNotifications.model'
import { sendPushNotification } from './webPush'
import { RELEASE_VERSION } from '../config/release'

export const notifyUsersOfRelease = async () => {
  const subscriptions = await PushSubscription.find().lean()
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendPushNotification(
          { endpoint: subscription.endpoint, keys: subscription.keys },
          {
            title: 'JM Panel actualizado',
            body: 'Hay una actualización. Vuelve a iniciar sesión para continuar.',
            url: '/',
            tag: `release-${RELEASE_VERSION}`
          }
        )
      } catch (error) {
        if ([401, 403, 404, 410].includes(error?.statusCode)) {
          await PushSubscription.deleteOne({ _id: subscription._id })
        }
      }
    })
  )
}
