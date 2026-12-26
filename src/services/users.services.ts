import axios from '@/libs/axios'
import publicApi from '@/libs/publicApi'

export interface UserRecord {
  _id: string
  username: string
  fullName?: string
  isAdmin?: boolean
  haveSchedule?: boolean
  schedule?: Record<string, { enabled?: boolean; start?: string; end?: string }>
  salary?: number
  payment?: {
    amount?: number
    paidAt?: string
    period?: string
    isToday?: boolean
    date: string
  } | null
}

export interface UserPage {
  data: UserRecord[]
  page: number
  limit: number
  total: number
  hasNextPage: boolean
}

export interface UserInput {
  username: string
  password?: string
  fullName?: string
  email?: string
  isAdmin?: boolean
  haveSchedule?: boolean
  schedule?: UserRecord['schedule']
  salary?: number
  [key: string]: unknown
}

export interface UserMutationInput {
  id: string
  data: UserInput
}

export interface UserQuery {
  page: number
  limit: number
  search?: string
  signal?: AbortSignal
}

export const login = (values: { username: string; password: string }) => publicApi.post('/api/users/login', values)

export const logout = () => axios.post('/api/users/logout')

export const revokeUserSessions = async (id: string) => {
  const { data } = await axios.post(`/api/users/${id}/logout`)
  return data
}

export const getAssignableUsers = async (): Promise<UserRecord[]> => {
  const { data } = await axios.get('/api/users/assignable')
  return data
}

export const getCurrentUser = async (): Promise<UserRecord> => {
  const { data } = await axios.get('/api/users/me')
  return data
}

export const getUsersPage = async ({ page, limit, search, signal }: UserQuery): Promise<UserPage> => {
  const { data } = await axios.get('/api/users', {
    signal,
    params: { page, limit, ...(search ? { search } : {}) }
  })
  return data
}

const withoutEmail = ({ email: _email, ...user }: UserInput): Omit<UserInput, 'email'> => user

export const registerUser = async (userData: UserInput) => {
  const { data } = await axios.post('/api/users/register', withoutEmail(userData))
  return data
}

export const updateUser = async (id: string, userData: UserInput) => {
  const { data } = await axios.put(`/api/users/${id}`, withoutEmail(userData))
  return data
}

export const deleteUser = async (id: string) => {
  const { data } = await axios.delete(`/api/users/${id}`)
  return data
}
