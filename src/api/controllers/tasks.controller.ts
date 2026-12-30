/**
 * Tasks. Base: /api/tasks (token)
 */
import { TASK_STATUS } from '../models/tasks.model'
import { publicFailure } from '../middleware/handleErrors'
import { getPagination } from '../utils/pagination'
import {
  createTaskRecord,
  deleteTaskRecord,
  getTaskById,
  listTasks,
  listTasksByStatus,
  readPage,
  updateTaskRecord
} from '../services/tasks.service'
import { httpError, type ApiResponse, type NativeRequest } from '../types'

export const getTasks = async (req: NativeRequest, res: ApiResponse) => {
  const pagination = getPagination(req.query)
  if (pagination.error) {
    return res.status(400).json({ message: pagination.error })
  }

  try {
    const tasks = await listTasks(req.query, {
      sort: { createdAt: -1 },
      pagination,
      actor: { isAdmin: req.isAdmin, userId: req.user.id }
    })
    res.status(200).json(tasks)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al cargar los pendientes', error)
  }
}

export const getTask = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const task = await getTaskById(req.params.id, {
      isAdmin: req.isAdmin,
      userId: req.user.id
    })
    res.status(200).json(task)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al cargar el pendiente', error)
  }
}

export const createTask = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const populatedTask = await createTaskRecord({
      body: req.body,
      userId: req.user.id,
      isAdmin: req.isAdmin
    })
    res.status(201).json(populatedTask)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al crear el pendiente', error)
  }
}

export const updateTask = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const updatedTask = await updateTaskRecord({
      id: req.params.id,
      body: req.body,
      userId: req.user.id,
      isAdmin: req.isAdmin,
      req
    })
    res.status(200).json(updatedTask)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al actualizar el pendiente', error)
  }
}

export const deleteTask = async (req: NativeRequest, res: ApiResponse) => {
  try {
    await deleteTaskRecord({ id: req.params.id, req })
    res.status(200).json({ message: 'Pendiente eliminado' })
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al eliminar el pendiente', error)
  }
}

export const getPendingTasks = async (req: NativeRequest, res: ApiResponse) => {
  const pagination = readPage(req.query)
  if (pagination.error) {
    return res.status(400).json({ message: pagination.error })
  }

  try {
    const pendingTasks = await listTasksByStatus(
      TASK_STATUS.pending,
      req.query,
      {
        isAdmin: req.isAdmin,
        userId: req.user.id
      }
    )
    res.status(200).json(pendingTasks)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al cargar los pendientes', error)
  }
}

export const getCompletedTasks = async (req: NativeRequest, res: ApiResponse) => {
  const pagination = readPage(req.query)
  if (pagination.error) {
    return res.status(400).json({ message: pagination.error })
  }

  try {
    const completedTasks = await listTasksByStatus(
      TASK_STATUS.completed,
      req.query,
      { isAdmin: req.isAdmin, userId: req.user.id }
    )
    res.status(200).json(completedTasks)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status)
      return res.status(normalized.status).json({ message: normalized.message })
    publicFailure(res, 500, 'Error al cargar los pendientes', error)
  }
}
