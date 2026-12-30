import { publicFailure } from '../middleware/handleErrors'
import {
  createChatMessage,
  getChatUnreadCount,
  listAdminChatConversations,
  listAdminChatHistory,
  listAdminChatUsers,
  listChatContacts,
  listChatMessages,
  markChatRead
} from '../services/chat.service'
import { sendPushToUser } from '../utils/pushService'
import { logError } from '../utils/logError'
import { httpError, queryValue, type ApiResponse, type NativeRequest } from '../types'

export const getChatContacts = async (req: NativeRequest, res: ApiResponse) => {
  try {
    res.status(200).json(await listChatContacts(req.userId))
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar los contactos', error)
  }
}

export const getChatMessages = async (req: NativeRequest, res: ApiResponse) => {
  try {
    res.status(200).json({
      messages: await listChatMessages(
        req.userId,
        queryValue(req.query.recipientId),
        Number(queryValue(req.query.limit)) || 100
      )
    })
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar el chat', error)
  }
}

export const getChatUnread = async (req: NativeRequest, res: ApiResponse) => {
  try {
    res.status(200).json({ count: await getChatUnreadCount(req.userId) })
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar los mensajes sin leer', error)
  }
}

export const getAdminChatHistory = async (req: NativeRequest, res: ApiResponse) => {
  try {
    res.status(200).json(
      await listAdminChatHistory({
        page: req.query?.page,
        limit: req.query?.limit,
        search: req.query?.search,
        senderId: req.query?.senderId,
        recipientId: req.query?.recipientId
      })
    )
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar el historial de chats', error)
  }
}

export const getAdminChatUsers = async (req: NativeRequest, res: ApiResponse) => {
  try {
    res.status(200).json(await listAdminChatUsers(req.query))
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar los usuarios con chats', error)
  }
}

export const getAdminChatConversations = async (req: NativeRequest, res: ApiResponse) => {
  try {
    res.status(200).json(
      await listAdminChatConversations({
        userId: req.query?.userId,
        page: req.query?.page,
        limit: req.query?.limit
      })
    )
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar las conversaciones', error)
  }
}

export const readChatMessages = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const body = req.body as { senderId?: string }
    await markChatRead(req.userId, body.senderId || '')
    res.status(204).end()
  } catch (error) {
    publicFailure(res, 500, 'Error al marcar los mensajes como leídos', error)
  }
}

export const postChatMessage = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const body = req.body as { recipientId?: string; body?: string }
    const message = await createChatMessage({
      userId: req.userId,
      recipientId: body.recipientId || '',
      body: body.body || ''
    })
    sendPushToUser(body.recipientId || '', {
      title: `Mensaje de ${message.sender.fullName || message.sender.username}`,
      body: message.body,
      url: '/chat',
      tag: `chat-${message.sender.id}`
    }).catch((error) => logError('push.chat.http', error))
    res.status(201).json(message)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al enviar el mensaje', error)
  }
}
