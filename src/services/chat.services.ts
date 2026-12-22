import axios from '@/libs/axios'

export const getChatContacts = async () =>
  (await axios.get('/api/chat/contacts')).data
export const getChatMessages = async (recipientId: string) =>
  (await axios.get('/api/chat/messages', { params: { recipientId } })).data
