import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import UserModel from '../models/users.model'
import { RELEASE_VERSION } from '../config/release'
import { roundMoney } from '../utils/money'
import {
  assertUnpaginatedResultLimit,
  escapeRegex,
  MAX_UNPAGINATED_RESULTS
} from '../utils/pagination'
import { USER_FIELDS } from '../utils/projections'
import type { RequestBody } from '../types'
import type { UserSchedule } from '../models/users.model'

const TOKEN_TTL = process.env.TOKEN_TTL || '7d'

export const buildUsersFilter = ({ search }: { search?: unknown } = {}) => {
  const filter: RequestBody = {}
  const term = typeof search === 'string' ? search.trim() : ''
  if (term) {
    filter.$or = ['username', 'fullName'].map((field) => ({
      [field]: { $regex: escapeRegex(term), $options: 'i' }
    }))
  }
  return filter
}

export const listAssignableUsers = async () => {
  const users = await UserModel.find({}, USER_FIELDS)
    .sort({ username: 1 })
    .limit(MAX_UNPAGINATED_RESULTS + 1)
    .lean()
  assertUnpaginatedResultLimit(users)
  return users
}

export const asBoolean = (value: unknown): boolean | undefined => {
  if (value === true || value === 'true') return true
  if (value === false || value === 'false') return false
  return undefined
}

const SCHEDULE_DAYS = [
  ['monday', 'lunes'],
  ['tuesday', 'martes'],
  ['wednesday', 'miércoles'],
  ['thursday', 'jueves'],
  ['friday', 'viernes'],
  ['saturday', 'sábado'],
  ['sunday', 'domingo']
]
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

export const normalizeSchedule = (value: unknown): UserSchedule => {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const schedule = {} as UserSchedule
  for (const [day, label] of SCHEDULE_DAYS) {
    const row = source[day] && typeof source[day] === 'object'
      ? source[day] as Record<string, unknown>
      : {}
    const enabled = row.enabled === true || row.enabled === 'true'
    const start = String(row.start || '').trim()
    const end = String(row.end || '').trim()
    if (enabled && (!TIME.test(start) || !TIME.test(end) || start >= end)) {
      const error = new Error(
        `Horario inválido el ${label}. La entrada tiene que ser antes de la salida.`
      )
      error.status = 400
      throw error
    }
    schedule[day] = {
      enabled,
      start: enabled ? start : '',
      end: enabled ? end : ''
    }
  }
  return schedule
}

export const normalizeSalary = (value: unknown): number => {
  if (value === undefined || value === null || String(value).trim() === '') {
    const error = new Error(
      'El salario semanal es requerido para usuarios con horario'
    )
    error.status = 400
    throw error
  }
  const salary = Number(value)
  if (!Number.isFinite(salary) || salary < 0) {
    const error = new Error('El salario semanal debe ser un importe válido')
    error.status = 400
    throw error
  }
  return roundMoney(salary)
}

export const authenticateUser = async ({ username, password }: { username?: unknown; password?: unknown }) => {
  if (!username || !password) {
    const error = new Error('Usuario y contraseña son requeridos')
    error.status = 400
    throw error
  }
  if (typeof username !== 'string' || typeof password !== 'string') {
    const error = new Error('Datos inválidos')
    error.status = 400
    throw error
  }

  const existUser = await UserModel.findOne({ username })
  if (!existUser) {
    const error = new Error('Usuario y/o contraseña no válida')
    error.status = 401
    throw error
  }

  const isValid = await bcrypt.compare(password, existUser.password)
  if (!isValid) {
    const error = new Error('Usuario y/o contraseña no válida')
    error.status = 401
    throw error
  }

  const token = jwt.sign(
    {
      id: existUser._id,
      username: existUser.username,
      isAdmin: Boolean(existUser.isAdmin),
      tv: existUser.tokenVersion ?? 0,
      sv: RELEASE_VERSION
    },
    process.env.SECURITY_JM || '',
    { expiresIn: TOKEN_TTL as jwt.SignOptions['expiresIn'], algorithm: 'HS256' }
  )

  return {
    token,
    username: existUser.username,
    isAdmin: Boolean(existUser.isAdmin)
  }
}

export const hashPassword = (password: string) => bcrypt.hash(password, 10)
