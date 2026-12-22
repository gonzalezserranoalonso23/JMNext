import { publicFailure } from '../middleware/handleErrors'
import {
  createChatMessage,
  getChatUnreadCount,
  listChatContacts,
  listChatMessages,
  markChatRead
} from '../services/chat.service'

export const getChatContacts = async (req, res) => {
  try {
    res.status(200).json(await listChatContacts(req.userId))
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar los contactos', error)
  }
}

export const getChatMessages = async (req, res) => {
  try {
    res.status(200).json({
      messages: await listChatMessages(
        req.userId,
        req.query.recipientId,
        req.query.limit
      )
    })
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar el chat', error)
  }
}

export const getChatUnread = async (req, res) => {
  try {
    res.status(200).json({ count: await getChatUnreadCount(req.userId) })
  } catch (error) {
    publicFailure(res, 500, 'Error al cargar los mensajes sin leer', error)
  }
}

export const readChatMessages = async (req, res) => {
  try {
    await markChatRead(req.userId, req.body?.senderId)
    res.status(204).end()
  } catch (error) {
    publicFailure(res, 500, 'Error al marcar los mensajes como leídos', error)
  }
}

export const postChatMessage = async (req, res) => {
  try {
    res.status(201).json(
      await createChatMessage({
        userId: req.userId,
        recipientId: req.body?.recipientId,
        body: req.body?.body
      })
    )
  } catch (error) {
    if (error.status)
      return res.status(error.status).json({ message: error.message })
    publicFailure(res, 500, 'Error al enviar el mensaje', error)
  }
}
