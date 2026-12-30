/**
 * Users and auth. Base: /api/users
 */
import { isValidObjectId } from 'mongoose'
import UserModel from '../models/users.model'
import {
  asBoolean,
  authenticateUser,
  buildUsersFilter,
  hashPassword,
  listAssignableUsers,
  normalizeSalary,
  normalizeSchedule,
} from '../services/users.service'
import {
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  getPagination,
  MAX_UNPAGINATED_RESULTS
} from '../utils/pagination'
import { getVisiblePayment } from '../services/paymentVisibility.service'
import { logError } from '../utils/logError'
import { httpError, type ApiResponse, type NativeRequest } from '../types'

const sendUserError = (res: ApiResponse, error: unknown, fallback: string) => {
  const normalized = httpError(error)
  if (!normalized.status) logError('users', error)
  res.status(normalized.status || 500).json({
    message: normalized.status ? normalized.message : fallback
  })
}

const setAuthCookie = (res: ApiResponse, token: string, maxAge: number) => {
  if (typeof res.setHeader !== 'function') return
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `jm-auth=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`
  )
}

const getAssignableUsers = async (_req: NativeRequest, res: ApiResponse) => {
  try {
    const users = await listAssignableUsers()
    res.status(200).json(users)
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status) {
      return res.status(normalized.status).json({ message: normalized.message })
    }
    logError('users.assignable', error)
    res.status(500).json({ message: 'Error al obtener usuarios' })
  }
}

const getUsers = async (req: NativeRequest, res: ApiResponse) => {
  const pagination = getPagination(req.query)
  if (pagination.error) {
    return res.status(400).json({ message: pagination.error })
  }

  try {
    const filter = await buildUsersFilter({
      search: typeof req.query?.search === 'string' ? req.query.search : undefined
    })
    const base = () => UserModel.find(filter).select('-password -tokenVersion')

    if (!pagination.requested) {
      const data = await base()
        .sort({ username: 1 })
        .limit(MAX_UNPAGINATED_RESULTS + 1)
        .lean()
      assertUnpaginatedResultLimit(data)
      return res.status(200).json(data)
    }

    const [data, total] = await Promise.all([
      base()
        .sort({ username: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      UserModel.countDocuments(filter)
    ])

    return res
      .status(200)
      .json(createPaginatedResponse(data, total, pagination))
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status) {
      return res.status(normalized.status).json({ message: normalized.message })
    }
    logError('users.list', error)
    res.status(500).json({ message: 'Error al cargar los usuarios' })
  }
}

const getCurrentUser = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const data = await UserModel.findById(req.userId)
      .select('-password -tokenVersion')
      .lean()
    if (!data) return res.status(404).json({ message: 'Usuario no encontrado' })
    const payment = await getVisiblePayment(req.userId)
    res.setHeader('Cache-Control', 'private, no-store')
    res.status(200).json({ ...data, payment })
  } catch (error) {
    logError('users.profile', error)
    res.status(500).json({ message: 'Error al cargar el perfil' })
  }
}

const getUser = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await UserModel.findById(id)
      .select('-password -tokenVersion')
      .lean()
    if (!data)
      return res.status(404).json({ message: 'Usuario no encontrado' })
    res.status(200).json(data)
  } catch (error) {
    logError('users.get', error)
    res.status(500).json({ message: 'Error al cargar el usuario' })
  }
}

const loginUser = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const result = await authenticateUser(req.body || {})
    setAuthCookie(res, result.token, 60 * 60 * 24 * 7)
    res.status(200).json(result)
  } catch (error) {
    sendUserError(res, error, 'Error al iniciar sesión')
  }
}

const registerUser = async (req: NativeRequest, res: ApiResponse) => {
  const { username, password, fullName } = req.body
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password)
    return res
      .status(400)
      .json({ message: 'Usuario y contraseña son requeridos' })
  try {
    const existUser = await UserModel.findOne({ username }).select('_id').lean()
    if (existUser)
      return res.status(409).json({ message: 'El usuario ya existe' })

    const passCrypt = await hashPassword(password)
    const isAdmin = asBoolean(req.body.isAdmin) === true
    const withSchedule = asBoolean(req.body.haveSchedule) === true
    const salary = withSchedule ? normalizeSalary(req.body.salary) : undefined
    const newUser = new UserModel({
      username,
      password: passCrypt,
      fullName: typeof fullName === 'string' ? fullName : undefined,
      isAdmin,
      haveSchedule: withSchedule,
      ...(withSchedule
        ? { schedule: normalizeSchedule(req.body.schedule), salary }
        : {})
    })
    const saved = await newUser.save()
    res.status(201).json({ username: saved.username })
  } catch (error) {
    sendUserError(res, error, 'Error al registrar el usuario')
  }
}

const updateUser = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  const { username, password, fullName } = req.body
  const usernameValue = typeof username === 'string' ? username : undefined
  const passwordValue = typeof password === 'string' ? password : undefined
  const fullNameValue = typeof fullName === 'string' ? fullName : undefined
  try {
    const existing = await UserModel.findById(id)
      .select('username isAdmin haveSchedule schedule salary')
      .lean()
    if (!existing)
      return res.status(404).json({ message: 'Usuario no encontrado' })

    const requestedSchedule =
      asBoolean(req.body.haveSchedule) ?? Boolean(existing.haveSchedule)
    const requestedAdmin = asBoolean(req.body.isAdmin)
    const haveSchedule = requestedSchedule
    const update: Record<string, unknown> = Object.fromEntries(
      Object.entries({
        username: usernameValue,
        fullName: fullNameValue,
        isAdmin: requestedAdmin,
        haveSchedule
      }).filter(([, value]) => value !== undefined)
    )
    const clearSchedule = haveSchedule === false
    if (haveSchedule === true) {
      if (req.body.schedule !== undefined) {
        update.schedule = normalizeSchedule(req.body.schedule)
      }
      update.salary = normalizeSalary(
        req.body.salary !== undefined ? req.body.salary : existing.salary
      )
    }
    const revokeSessions =
      Boolean(passwordValue) || requestedAdmin !== undefined
    if (passwordValue) update.password = await hashPassword(passwordValue)

    const data = await UserModel.findOneAndUpdate(
        { _id: id },
        {
          $set: update,
          ...(clearSchedule ? { $unset: { schedule: '', salary: '' } } : {}),
          ...(revokeSessions ? { $inc: { tokenVersion: 1 } } : {})
        },
        { returnDocument: 'after', runValidators: true }
      ).select('-password -tokenVersion').lean()
    if (!data) return res.status(404).json({ message: 'Usuario no encontrado' })
    res.status(200).json(data)
  } catch (error) {
    sendUserError(res, error, 'Error al actualizar el usuario')
  }
}

const logoutUser = async (req: NativeRequest, res: ApiResponse) => {
  try {
    await UserModel.updateOne(
      { _id: req.userId },
      { $inc: { tokenVersion: 1 } }
    )
    setAuthCookie(res, '', 0)
    res.status(200).json({ message: 'Sesión cerrada' })
  } catch (error) {
    logError('users.logout', error)
    res.status(500).json({ message: 'Error al cerrar sesión' })
  }
}

const revokeUserSessions = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const target = await UserModel.findById(id).select('_id').lean()
    if (!target)
      return res.status(404).json({ message: 'Usuario no encontrado' })
    await UserModel.updateOne({ _id: id }, { $inc: { tokenVersion: 1 } })
    res.status(200).json({ message: 'Sesiones cerradas' })
  } catch (error) {
    logError('users.revoke', error)
    res.status(500).json({ message: 'Error al cerrar las sesiones' })
  }
}

const deleteUser = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const existing = await UserModel.findById(id).select('_id').lean()
    if (!existing)
      return res.status(404).json({ message: 'Usuario no encontrado' })
    const data = await UserModel.deleteOne({ _id: id })
    if (data.deletedCount === 0)
      return res.status(404).json({ message: 'Usuario no encontrado' })
    res.status(200).json({ message: 'Usuario eliminado exitosamente' })
  } catch (error) {
    sendUserError(res, error, 'Error al eliminar el usuario')
  }
}

export {
  getUser,
  getUsers,
  getAssignableUsers,
  getCurrentUser,
  loginUser,
  registerUser,
  updateUser,
  deleteUser,
  logoutUser,
  revokeUserSessions
}
