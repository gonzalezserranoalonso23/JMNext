import { publicFailure } from '../middleware/handleErrors'
import {
  createChatMessage,
  listChatContacts,
  listChatMessages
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
    res
      .status(200)
      .json({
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

export const postChatMessage = async (req, res) => {
  try {
    res
      .status(201)
      .json(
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
