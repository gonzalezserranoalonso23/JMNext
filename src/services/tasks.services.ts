import axios from '@/libs/axios'

export interface TaskUser {
  _id: string
  username: string
  fullName?: string
}

export interface Task {
  _id: string
  title: string
  description?: string
  priority?: string
  status?: string
  createdAt?: string
  completedAt?: string | null
  createdBy?: TaskUser
  assignedTo?: TaskUser | null
  completedBy?: TaskUser | null
}

export interface TaskPage {
  data: Task[]
  page: number
  hasNextPage: boolean
  total: number
}

export interface TaskQuery {
  page: number
  limit: number
  signal?: AbortSignal
}

export interface TaskInput {
  title: string
  description?: string
  priority?: string
  assignedTo?: string | null
}

export interface TaskUpdateInput extends Partial<TaskInput> {
  status?: string
}

export interface TaskMutationInput {
  id: string
  data: TaskUpdateInput
}

export const getPendingTasks = async ({ page, limit, signal }: TaskQuery): Promise<TaskPage> => {
  const { data } = await axios.get<TaskPage>('/api/tasks/pending', {
    signal,
    params: { page, limit }
  })
  return data
}

export const getCompletedTasks = async ({ page, limit, signal }: TaskQuery): Promise<TaskPage> => {
  const { data } = await axios.get<TaskPage>('/api/tasks/completed', {
    signal,
    params: { page, limit }
  })
  return data
}

export const createTask = async (taskData: TaskInput): Promise<Task> => {
  const { data } = await axios.post<Task>('/api/tasks', taskData)
  return data
}

export const updateTask = async (id: string, taskData: TaskUpdateInput): Promise<Task> => {
  const { data } = await axios.put<Task>(`/api/tasks/${id}`, taskData)
  return data
}

export const deleteTask = async (id: string): Promise<{ message: string }> => {
  const { data } = await axios.delete<{ message: string }>(`/api/tasks/${id}`)
  return data
}
