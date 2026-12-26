import axios from '@/libs/axios'
import publicApi from '@/libs/publicApi'

export interface UserInput {
  username: string
  password?: string
  fullName?: string
  email?: string
  isAdmin?: boolean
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

export const getAssignableUsers = async () => {
  const { data } = await axios.get('/api/users/assignable')
  return data
}

export const getCurrentUser = async () => {
  const { data } = await axios.get('/api/users/me')
  return data
}

export const getUsersPage = async ({ page, limit, search, signal }: UserQuery) => {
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
