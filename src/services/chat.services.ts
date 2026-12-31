import axios from '@/libs/axios'

export interface ChatPerson {
  id: string
  username: string
  fullName?: string
}

export interface ChatContact {
  _id: string
  username: string
  fullName?: string
  unreadCount?: number
}

export interface ChatSummary extends ChatContact {
  lastMessage?: string
  messageCount?: number
  lastMessageAt?: string
}

export interface ChatMessageRecord {
  id: string
  body: string
  createdAt: string | null
  sender: ChatPerson
  recipient: ChatPerson
}

export interface ChatMessagesResponse {
  messages: ChatMessageRecord[]
}

export interface ChatUnreadCount {
  count: number
}

export interface ChatPage<T> {
  data: T[]
  page: number
  limit: number
  total: number
  hasNextPage: boolean
}

interface ChatHistoryQuery {
  page?: number
  limit?: number
  search?: string
  senderId?: string
  recipientId?: string
}

interface ChatUsersQuery {
  page?: number
  limit?: number
  search?: string
}

interface ChatConversationsQuery {
  userId: string
  page?: number
  limit?: number
}

export const getChatContacts = async () =>
  (await axios.get<ChatContact[]>('/api/chat/contacts')).data

export const getChatMessages = async (recipientId: string) =>
  (
    await axios.get<ChatMessagesResponse>('/api/chat/messages', {
      params: { recipientId }
    })
  ).data

export const getChatUnread = async () =>
  (await axios.get<ChatUnreadCount>('/api/chat/unread')).data

export const getAdminChatHistory = async ({
  page = 1,
  limit = 50,
  search = '',
  senderId = '',
  recipientId = ''
}: ChatHistoryQuery = {}) =>
  (
    await axios.get<ChatPage<ChatMessageRecord>>('/api/chat/history', {
      params: { page, limit, search, senderId, recipientId }
    })
  ).data

export const getAdminChatUsers = async ({
  page = 1,
  limit = 50,
  search = ''
}: ChatUsersQuery = {}) =>
  (
    await axios.get<ChatPage<ChatSummary>>('/api/chat/history/users', {
      params: { page, limit, search }
    })
  ).data

export const getAdminChatConversations = async ({
  userId,
  page = 1,
  limit = 50
}: ChatConversationsQuery) =>
  (
    await axios.get<ChatPage<ChatSummary>>(
      '/api/chat/history/conversations',
      { params: { userId, page, limit } }
    )
  ).data

export const markChatRead = async (senderId: string) =>
  axios.patch<void>('/api/chat/messages/read', { senderId })

export const postChatMessage = async (recipientId: string, body: string) =>
  (
    await axios.post<ChatMessageRecord>('/api/chat/messages', {
      recipientId,
      body
    })
  ).data
