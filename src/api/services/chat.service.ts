import mongoose from 'mongoose'
import ChatMessage from '../models/chatMessage.model'
import User from '../models/users.model'

interface ChatPerson {
  _id?: unknown
  username?: string
  fullName?: string
}

interface ChatMessageLike {
  _id?: { getTimestamp?: () => Date } | unknown
  id?: unknown
  body?: string
  createdAt?: { $date?: unknown } | unknown
  readAt?: unknown
  sender?: ChatPerson | unknown
  recipient?: ChatPerson | unknown
}

interface AdminChatHistoryQuery {
  page?: unknown
  limit?: unknown
  search?: unknown
  senderId?: unknown
  recipientId?: unknown
}

interface AdminChatUsersQuery {
  page?: unknown
  limit?: unknown
  search?: unknown
}

interface AdminChatConversationsQuery {
  userId?: unknown
  page?: unknown
  limit?: unknown
}

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const messageCreatedAt = (message: ChatMessageLike) => {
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

const formatMessage = (message: ChatMessageLike) => ({
  id: String(message._id),
  body: message.body,
  createdAt: messageCreatedAt(message),
  readAt: message.readAt || null,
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

export const listAdminChatHistory = async ({
  page = 1,
  limit = 50,
  search = '',
  senderId = '',
  recipientId = ''
}: AdminChatHistoryQuery = {}) => {
  const safePage = Math.max(Number(page) || 1, 1)
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100)
  const cleanSearch = String(search || '').trim().slice(0, 100)
  const filter: Record<string, unknown> = {}

  if (senderId) {
    filter.sender = mongoose.isValidObjectId(senderId)
      ? new mongoose.Types.ObjectId(senderId)
      : null
  }
  if (recipientId) {
    filter.recipient = mongoose.isValidObjectId(recipientId)
      ? new mongoose.Types.ObjectId(recipientId)
      : null
  }

  if (cleanSearch) {
    const expression = new RegExp(escapeRegex(cleanSearch), 'i')
    const matchingUsers = await User.find({
      $or: [{ username: expression }, { fullName: expression }]
    })
      .select('_id')
      .lean()
    const userIds = matchingUsers.map((user) => user._id)
    filter.$or = [
      { body: expression },
      ...(userIds.length
        ? [{ sender: { $in: userIds } }, { recipient: { $in: userIds } }]
        : [])
    ]
  }

  const [messages, total] = await Promise.all([
    ChatMessage.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('sender recipient', 'username fullName')
      .lean(),
    ChatMessage.countDocuments(filter)
  ])

  return {
    data: messages.map(formatMessage),
    page: safePage,
    limit: safeLimit,
    total,
    hasNextPage: safePage * safeLimit < total
  }
}

const pagedAggregation = async (pipeline: mongoose.PipelineStage[], page = 1, limit = 50) => {
  const safePage = Math.max(Number(page) || 1, 1)
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100)
  const result = await ChatMessage.aggregate([
    ...pipeline,
    {
      $facet: {
        data: [{ $skip: (safePage - 1) * safeLimit }, { $limit: safeLimit }],
        count: [{ $count: 'total' }]
      }
    }
  ])
  const data = result[0]?.data || []
  const total = result[0]?.count?.[0]?.total || 0
  return {
    data,
    page: safePage,
    limit: safeLimit,
    total,
    hasNextPage: safePage * safeLimit < total
  }
}

export const listAdminChatUsers = async ({ page = 1, limit = 50, search = '' }: AdminChatUsersQuery = {}) => {
  const cleanSearch = String(search || '').trim().slice(0, 100)
  const pipeline: mongoose.PipelineStage[] = [
    { $sort: { _id: -1 } },
    {
      $project: {
        participants: ['$sender', '$recipient'],
        messageCount: { $literal: 1 },
        lastMessage: '$body',
        lastMessageAt: { $ifNull: ['$createdAt', { $toDate: '$_id' }] }
      }
    },
    { $unwind: '$participants' },
    {
      $group: {
        _id: '$participants',
        messageCount: { $sum: '$messageCount' },
        lastMessage: { $first: '$lastMessage' },
        lastMessageAt: { $first: '$lastMessageAt' }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' }
  ]
  if (cleanSearch) {
    const expression = new RegExp(escapeRegex(cleanSearch), 'i')
    pipeline.push({
      $match: {
        $or: [{ 'user.username': expression }, { 'user.fullName': expression }]
      }
    })
  }
  pipeline.push(
    { $sort: { lastMessageAt: -1 } },
    {
      $project: {
        _id: 1,
        username: '$user.username',
        fullName: '$user.fullName',
        messageCount: 1,
        lastMessage: 1,
        lastMessageAt: 1
      }
    }
  )
  return pagedAggregation(pipeline, page, limit)
}

export const listAdminChatConversations = async ({ userId, page = 1, limit = 50 }: AdminChatConversationsQuery = {}) => {
  if (!mongoose.isValidObjectId(userId))
    return { data: [], page: 1, limit: Number(limit) || 50, total: 0, hasNextPage: false }
  const selectedUser = new mongoose.Types.ObjectId(userId)
  const pipeline: mongoose.PipelineStage[] = [
    { $match: { $or: [{ sender: selectedUser }, { recipient: selectedUser }] } },
    { $sort: { _id: -1 } },
    {
      $project: {
        counterpart: {
          $cond: [{ $eq: ['$sender', selectedUser] }, '$recipient', '$sender']
        },
        messageCount: { $literal: 1 },
        lastMessage: '$body',
        lastMessageAt: { $ifNull: ['$createdAt', { $toDate: '$_id' }] }
      }
    },
    {
      $group: {
        _id: '$counterpart',
        messageCount: { $sum: '$messageCount' },
        lastMessage: { $first: '$lastMessage' },
        lastMessageAt: { $first: '$lastMessageAt' }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    { $sort: { lastMessageAt: -1 } },
    {
      $project: {
        _id: 1,
        username: '$user.username',
        fullName: '$user.fullName',
        messageCount: 1,
        lastMessage: 1,
        lastMessageAt: 1
      }
    }
  ]
  return pagedAggregation(pipeline, page, limit)
}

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
