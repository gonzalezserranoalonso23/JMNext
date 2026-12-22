import { isValidObjectId } from 'mongoose'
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

const asId = (value) => {
  if (!value) return ''
  if (typeof value === 'object') return String(value._id || value)
  return String(value)
}

export const canManageTask = (task, req) => {
  if (req.isAdmin === true) return true
  const userId = asId(req.userId || req.user?.id)
  if (!userId) return false
  return asId(task.createdBy) === userId || asId(task.assignedTo) === userId
}

const taskScope = ({ isAdmin, userId }: any = {}) => {
  if (isAdmin === true) return {}
  const id = asId(userId)
  if (!id) return { _id: null }
  return { $or: [{ createdBy: id }, { assignedTo: id }] }
}

const assertSelfAssignment = (assignee, userId, isAdmin) => {
  if (isAdmin !== true && assignee && asId(assignee) !== asId(userId)) {
    const error = new Error('Solo puedes asignar pendientes a ti mismo')
    error.status = 403
    throw error
  }
}

const notifyAssignee = (userId, task) => {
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

export const withUsers = (query) =>
  query
    .populate({ path: 'createdBy', ...personPopulate })
    .populate({ path: 'assignedTo', ...personPopulate })
    .populate({ path: 'completedBy', ...personPopulate })

export const resolveAssignee = async (value) => {
  if (value === undefined || value === null || value === '') return null
  if (!isValidObjectId(value)) return undefined
  const user = await User.findById(value).select('_id').lean()
  if (!user) return undefined
  return value
}

const pageOf = async (filter, sort, pagination) => {
  const listed = () => withUsers(Task.find(filter)).sort(sort).lean()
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

export const readPage = (query: any = {}) =>
  getPagination({
    page: query.page ?? 1,
    limit: query.limit ?? 20
  })

export const listTasks = async (
  query: any = {},
  { sort, pagination, actor }: any = {}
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
  status: any,
  query: any = {},
  actor: any = {}
) => {
  const pg = readPage(query)
  if (pg.error) {
    const error = new Error(pg.error)
    error.status = 400
    throw error
  }
  const sort =
    status === TASK_STATUS.completed ? { completedAt: -1 } : { createdAt: -1 }
  return pageOf({ status, ...taskScope(actor) }, sort, pg)
}

export const getTaskById = async (id: any, actor: any = {}) => {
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

export const createTaskRecord = async ({ body, userId, isAdmin }: any) => {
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
}: any) => {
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

  if (title) task.title = title
  if (description !== undefined) task.description = description
  if (priority) task.priority = priority

  if (assignedTo !== undefined) {
    const assignee = await resolveAssignee(assignedTo)
    if (assignee === undefined) {
      const error = new Error('Usuario asignado inválido')
      error.status = 400
      throw error
    }
    assertSelfAssignment(assignee, userId, isAdmin)
    task.assignedTo = assignee
    nextAssignee = asId(assignee)
  }

  if (status && status !== task.status) {
    task.status = status
    if (status === TASK_STATUS.completed) {
      task.completedBy = userId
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

export const deleteTaskRecord = async ({ id, req }: any) => {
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
