import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

export interface PushSubscriptionDocument {
  user: mongoose.Types.ObjectId
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
  expirationTime?: Date | null
  createdAt?: Date
  updatedAt?: Date
}

const pushSubscriptionSchema = createSchema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    endpoint: {
      type: String,
      required: true,
      unique: true
    },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true }
    },
    expirationTime: {
      type: Date,
      default: null
    }
  },
  { timestamps: { createdAt: true, updatedAt: true } }
)

export default (mongoose.models.PushSubscription ||
  mongoose.model<PushSubscriptionDocument>('PushSubscription', pushSubscriptionSchema)) as mongoose.Model<PushSubscriptionDocument>
