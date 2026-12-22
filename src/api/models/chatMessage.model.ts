import mongoose from 'mongoose'
import { createSchema } from '../config/createSchema'

const chatMessageSchema = createSchema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  readAt: { type: Date, default: null }
})

chatMessageSchema.index({ sender: 1, recipient: 1, createdAt: -1 })
chatMessageSchema.index({ recipient: 1, sender: 1, createdAt: -1 })
chatMessageSchema.index({ recipient: 1, readAt: 1, sender: 1 })

export default (mongoose.models.ChatMessage ||
  mongoose.model('ChatMessage', chatMessageSchema)) as mongoose.Model<any>
