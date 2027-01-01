import mongoose, { isValidObjectId } from 'mongoose'
import { USER_FIELDS } from '../utils/projections'
import Task, { TASK_PRIORITY, TASK_STATUS } from '../models/tasks.model'
import User from '../models/users.model'
import {
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  getPagination,
  MAX_UNPAGINATED_RESULTS
} from '../utils/pagination'
import { sendPushToUser } from '../utils/pushService'
import { logError } from '../utils/logError'
import type { AuthClaims, NativeRequest, RequestBody } from '../types'
import type { TaskDocument, TaskStatus } from '../models/tasks.model'

interface TaskActor {
  isAdmin?: boolean
  userId?: string
  id?: string
  user?: AuthClaims
}

interface TaskQuery {
  page?: unknown
  limit?: unknown
}

interface TaskBody {
  title?: unknown
  description?: unknown
  priority?: unknown
  status?: unknown
  assignedTo?: unknown
}

interface TaskMutationInput {
  id: unknown
  body: TaskBody
  userId: string
  isAdmin?: boolean
  req?: NativeRequest
}

const asId = (value: unknown): string => {
  if (!value) return ''
  if (typeof value === 'object' && value !== null && '_id' in value) {
    return String((value as { _id?: unknown })._id || value)
  }
  return String(value)
}

export const canManageTask = (task: Partial<TaskDocument>, req: TaskActor) => {
  if (req.isAdmin === true) return true
  const userId = asId(req.userId || req.user?.id)
  if (!userId) return false
  return asId(task.createdBy) === userId || asId(task.assignedTo) === userId
}

const taskScope = ({ isAdmin, userId }: TaskActor = {}): RequestBody => {
  if (isAdmin === true) return {}
  const id = asId(userId)
  if (!id) return { _id: null }
  return { $or: [{ createdBy: id }, { assignedTo: id }] }
}

const assertSelfAssignment = (assignee: unknown, userId: string, isAdmin?: boolean) => {
  if (isAdmin !== true && assignee && asId(assignee) !== asId(userId)) {
    const error = new Error('Solo puedes asignar pendientes a ti mismo')
    error.status = 403
    throw error
  }
}

const notifyAssignee = (userId: unknown, task: { title?: string; _id?: unknown } | null | undefined) => {
  const assigneeId = asId(userId)
  if (!assigneeId || !task) return
  sendPushToUser(assigneeId, {
    title: 'Pendiente asignado',
    body: task.title || 'Tienes un pendiente',
    url: '/todolist',
    tag: String(task._id || 'task')
  }).catch((error) => {
    logError('push.task', error)
  })
}

const personPopulate = {
  select: USER_FIELDS
}

export const withUsers = <T>(query: T): T => {
  const populated = query as unknown as {
    populate: (options: Record<string, unknown>) => unknown
  }
  populated.populate({ path: 'createdBy', ...personPopulate })
  populated.populate({ path: 'assignedTo', ...personPopulate })
  populated.populate({ path: 'completedBy', ...personPopulate })
  return query
}

export const resolveAssignee = async (value: unknown): Promise<string | null | undefined> => {
  if (value === undefined || value === null || value === '') return null
  if (!isValidObjectId(value)) return undefined
  const user = await User.findById(value).select('_id').lean()
  if (!user) return undefined
  return String(value)
}

const pageOf = async (
  filter: RequestBody,
  sort: Record<string, 1 | -1>,
  pagination: ReturnType<typeof getPagination>
) => {
  const listed = () => withUsers(Task.find(filter)).sort({ ...sort, _id: -1 }).lean()
  if (!pagination.requested) {
    const data = await listed().limit(MAX_UNPAGINATED_RESULTS + 1)
    assertUnpaginatedResultLimit(data)
    return data
  }

  const [data, total] = await Promise.all([
    listed().skip(pagination.skip).limit(pagination.limit),
    Task.countDocuments(filter)
  ])
  return createPaginatedResponse(data, total, pagination)
}

export const readPage = (query: TaskQuery = {}) =>
  getPagination({
    page: query.page ?? 1,
    limit: query.limit ?? 20
  })

export const listTasks = async (
  query: TaskQuery = {},
  { sort, pagination, actor }: { sort?: Record<string, 1 | -1>; pagination?: ReturnType<typeof getPagination>; actor?: TaskActor } = {}
) => {
  const pg = pagination || getPagination(query)
  if (pg.error) {
    const error = new Error(pg.error)
    error.status = 400
    throw error
  }
  return pageOf(taskScope(actor), sort || { createdAt: -1 }, pg)
}

export const listTasksByStatus = async (
  status: TaskStatus,
  query: TaskQuery = {},
  actor: TaskActor = {}
) => {
  const pg = readPage(query)
  if (pg.error) {
    const error = new Error(pg.error)
    error.status = 400
    throw error
  }
  const sort: Record<string, 1 | -1> =
    status === TASK_STATUS.completed ? { completedAt: -1 } : { createdAt: -1 }
  return pageOf({ status, ...taskScope(actor) }, sort, pg)
}

export const getTaskById = async (id: unknown, actor: TaskActor = {}) => {
  if (!isValidObjectId(id)) {
    const error = new Error('ID inválido')
    error.status = 400
    throw error
  }
  const task = await withUsers(Task.findById(id)).lean()
  if (!task) {
    const error = new Error('Pendiente no encontrado')
    error.status = 404
    throw error
  }
  if (!canManageTask(task, actor)) {
    const error = new Error('Pendiente no encontrado')
    error.status = 404
    throw error
  }
  return task
}

export const createTaskRecord = async ({ body, userId, isAdmin }: { body: TaskBody; userId: string; isAdmin?: boolean }) => {
  const { title, description, priority, assignedTo } = body
  if (!title) {
    const error = new Error('El título es requerido')
    error.status = 400
    throw error
  }
  const assignee = await resolveAssignee(assignedTo)
  if (assignee === undefined) {
    const error = new Error('Usuario asignado inválido')
    error.status = 400
    throw error
  }
  assertSelfAssignment(assignee, userId, isAdmin)

  const newTask = await new Task({
    title,
    description: description || '',
    priority: priority || TASK_PRIORITY.medium,
    assignedTo: assignee,
    createdBy: userId,
    status: TASK_STATUS.pending
  }).save()

  const populatedTask = await withUsers(Task.findById(newTask._id)).lean()
  notifyAssignee(assignee, populatedTask)
  return populatedTask
}

export const updateTaskRecord = async ({
  id,
  body,
  userId,
  isAdmin,
  req
}: TaskMutationInput) => {
  if (!isValidObjectId(id)) {
    const error = new Error('ID inválido')
    error.status = 400
    throw error
  }
  const task = await Task.findById(id)
  if (!task) {
    const error = new Error('Pendiente no encontrado')
    error.status = 404
    throw error
  }
  if (!canManageTask(task, req || { isAdmin, userId })) {
    const error = new Error('Solo puedes modificar un pendiente si es tuyo')
    error.status = 403
    throw error
  }

  const previousAssignee = asId(task.assignedTo)
  let nextAssignee = previousAssignee

  const { title, description, priority, status, assignedTo } = body

  if (typeof title === 'string' && title.trim()) task.title = title
  if (typeof description === 'string') task.description = description
  if (
    priority === TASK_PRIORITY.low ||
    priority === TASK_PRIORITY.medium ||
    priority === TASK_PRIORITY.high
  ) task.priority = priority

  if (assignedTo !== undefined) {
    const assignee = await resolveAssignee(assignedTo)
    if (assignee === undefined) {
      const error = new Error('Usuario asignado inválido')
      error.status = 400
      throw error
    }
    assertSelfAssignment(assignee, userId, isAdmin)
    task.assignedTo = assignee ? new mongoose.Types.ObjectId(assignee) : null
    nextAssignee = asId(assignee)
  }

  if (
    (status === TASK_STATUS.pending || status === TASK_STATUS.completed) &&
    status !== task.status
  ) {
    task.status = status
    if (status === TASK_STATUS.completed) {
      task.completedBy = new mongoose.Types.ObjectId(userId)
      task.completedAt = new Date()
    } else if (status === TASK_STATUS.pending) {
      task.completedBy = null
      task.completedAt = null
    }
  }

  await task.save()
  const updatedTask = await withUsers(Task.findById(id)).lean()
  if (
    task.status === TASK_STATUS.pending &&
    nextAssignee &&
    nextAssignee !== previousAssignee
  ) {
    notifyAssignee(nextAssignee, updatedTask)
  }
  return updatedTask
}

export const deleteTaskRecord = async ({ id, req }: { id: unknown; req: NativeRequest }) => {
  if (!isValidObjectId(id)) {
    const error = new Error('ID inválido')
    error.status = 400
    throw error
  }
  const task = await Task.findById(id).lean()
  if (!task) {
    const error = new Error('Pendiente no encontrado')
    error.status = 404
    throw error
  }
  if (!canManageTask(task, req)) {
    const error = new Error('Solo puedes eliminar un pendiente si es tuyo')
    error.status = 403
    throw error
  }
  await Task.findByIdAndDelete(id)
}
