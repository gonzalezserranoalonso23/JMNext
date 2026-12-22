import axios from '@/libs/axios'

export const getChatContacts = async () =>
  (await axios.get('/api/chat/contacts')).data
export const getChatMessages = async (recipientId: string) =>
  (await axios.get('/api/chat/messages', { params: { recipientId } })).data
export const getChatUnread = async () =>
  (await axios.get('/api/chat/unread')).data
export const markChatRead = async (senderId: string) =>
  axios.patch('/api/chat/messages/read', { senderId })
export const postChatMessage = async (recipientId: string, body: string) =>
  (await axios.post('/api/chat/messages', { recipientId, body })).data
