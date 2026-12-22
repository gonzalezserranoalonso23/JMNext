import mongoose from 'mongoose'
import ChatMessage from '../models/chatMessage.model'
import User from '../models/users.model'

const messageCreatedAt = (message: any) => {
  const rawCreatedAt =
    message.createdAt && typeof message.createdAt === 'object'
      ? message.createdAt.$date
      : message.createdAt
  if (rawCreatedAt && !Number.isNaN(new Date(rawCreatedAt).getTime())) {
    return rawCreatedAt
  }
  if (message._id && typeof message._id.getTimestamp === 'function') {
    return message._id.getTimestamp()
  }
  if (mongoose.isValidObjectId(message._id)) {
    return new mongoose.Types.ObjectId(message._id).getTimestamp()
  }
  if (mongoose.isValidObjectId(message.id)) {
    return new mongoose.Types.ObjectId(message.id).getTimestamp()
  }
  return null
}

const formatMessage = (message: any) => ({
  id: String(message._id),
  body: message.body,
  createdAt: messageCreatedAt(message),
  sender: {
    id: String(message.sender?._id || message.sender),
    username: message.sender?.username || '',
    fullName: message.sender?.fullName || ''
  },
  recipient: {
    id: String(message.recipient?._id || message.recipient),
    username: message.recipient?.username || '',
    fullName: message.recipient?.fullName || ''
  }
})

export const listChatContacts = async (userId: string) => {
  const contacts = await User.find({ _id: { $ne: userId } })
    .select('_id username fullName')
    .sort({ fullName: 1, username: 1 })
    .lean()
  const unread = await ChatMessage.aggregate([
    {
      $match: {
        recipient: userId,
        readAt: null
      }
    },
    { $group: { _id: '$sender', unreadCount: { $sum: 1 } } }
  ])
  const unreadBySender = new Map(
    unread.map((item) => [String(item._id), item.unreadCount])
  )
  return contacts.map((contact) => ({
    ...contact,
    unreadCount: unreadBySender.get(String(contact._id)) || 0
  }))
}

export const getChatUnreadCount = (userId: string) =>
  ChatMessage.countDocuments({ recipient: userId, readAt: null })

export const markChatRead = async (userId: string, senderId: string) =>
  ChatMessage.updateMany(
    { sender: senderId, recipient: userId, readAt: null },
    { $set: { readAt: new Date() } }
  )

export const listChatMessages = async (
  userId: string,
  recipientId: string,
  limit = 100
) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 100)
  const messages = await ChatMessage.find({
    $or: [
      { sender: userId, recipient: recipientId },
      { sender: recipientId, recipient: userId }
    ]
  })
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .populate('sender recipient', 'username fullName')
    .lean()
  return messages.reverse().map(formatMessage)
}

export const createChatMessage = async ({
  userId,
  recipientId,
  body
}: {
  userId: string
  recipientId: string
  body: unknown
}) => {
  const cleanBody = typeof body === 'string' ? body.trim() : ''
  if (!cleanBody)
    throw Object.assign(new Error('El mensaje no puede estar vacío'), {
      status: 400
    })
  if (cleanBody.length > 2000)
    throw Object.assign(
      new Error('El mensaje no puede superar 2000 caracteres'),
      { status: 400 }
    )
  const [sender, recipient] = await Promise.all([
    User.findById(userId).select('_id username fullName').lean(),
    User.findById(recipientId).select('_id username fullName').lean()
  ])
  if (!sender || !recipient)
    throw Object.assign(new Error('El destinatario no existe'), { status: 400 })
  const message = await ChatMessage.create({
    sender: sender._id,
    recipient: recipient._id,
    body: cleanBody
  })
  return formatMessage({ ...message.toObject(), sender, recipient })
}
