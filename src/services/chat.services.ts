import axios from '@/libs/axios'

export interface ChatSummary {
  _id: string
  id?: string
  username?: string
  fullName?: string
  lastMessage?: string
  messageCount?: number
  lastMessageAt?: string
  sender?: ChatSummary
  recipient?: ChatSummary
  body?: string
  createdAt?: string
}
export interface ChatPage { data: ChatSummary[]; hasNextPage?: boolean }

export const getChatContacts = async () =>
  (await axios.get('/api/chat/contacts')).data
export const getChatMessages = async (recipientId: string) =>
  (await axios.get('/api/chat/messages', { params: { recipientId } })).data
export const getChatUnread = async () =>
  (await axios.get('/api/chat/unread')).data
export const getAdminChatHistory = async ({
  page = 1,
  limit = 50,
  search = '',
  senderId = '',
  recipientId = ''
} = {}) =>
  (
    await axios.get('/api/chat/history', {
      params: { page, limit, search, senderId, recipientId }
    })
  ).data as ChatPage
export const getAdminChatUsers = async ({ page = 1, limit = 50, search = '' } = {}): Promise<ChatPage> =>
  (await axios.get('/api/chat/history/users', { params: { page, limit, search } })).data
export const getAdminChatConversations = async ({ userId, page = 1, limit = 50 }: { userId: string; page?: number; limit?: number }): Promise<ChatPage> =>
  (await axios.get('/api/chat/history/conversations', { params: { userId, page, limit } })).data
export const markChatRead = async (senderId: string) =>
  axios.patch('/api/chat/messages/read', { senderId })
export const postChatMessage = async (recipientId: string, body: string) =>
  (await axios.post('/api/chat/messages', { recipientId, body })).data
