import { prepareAttendance } from '../config/connection'
import Attendance from '../models/attendance.model'
import User, { type UserDocument } from '../models/users.model'
import type { RequestBody } from '../types'
import { isoDay } from '../../utils/dateDisplay'

interface AttendanceQuery {
  page?: unknown
  from?: unknown
  to?: unknown
}

interface LocationBody extends RequestBody {
  latitude?: unknown
  longitude?: unknown
}

interface PunchInput {
  userId: string
  isAdmin?: boolean
  body?: LocationBody
}

export const CLIENT_DATE = /^\d{4}-\d{2}-\d{2}$/
export const USER_FIELDS = 'username fullName'
export const RECORD_PAGE_SIZE = 10
const DEFAULT_RADIUS_METERS = 150

export const mexicoCityDate = (instant = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(instant)
  const value = (type: string) => parts.find((part) => part.type === type)?.value
  return `${value('year')}-${value('month')}-${value('day')}`
}

export const mexicoCityWeekday = (instant = new Date()) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    weekday: 'long'
  })
    .format(instant)
    .toLowerCase()

const weekdayOfClientDate = (date: string) =>
  mexicoCityWeekday(new Date(`${date}T12:00:00-06:00`))

export const worksToday = (user: Pick<UserDocument, 'haveSchedule' | 'schedule'> | null, instant = new Date()) =>
  user?.haveSchedule === true &&
  user.schedule?.[mexicoCityWeekday(instant)]?.enabled === true

export const worksOnDate = (user: Pick<UserDocument, 'schedule'>, date: string) =>
  user?.schedule?.[weekdayOfClientDate(date)]?.enabled === true

const readNumber = (value: unknown): number | null => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return null
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const distanceMeters = (fromLat: number, fromLng: number, toLat: number, toLng: number) => {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const earth = 6371000
  const latitudeDelta = toRadians(toLat - fromLat)
  const longitudeDelta = toRadians(toLng - fromLng)
  const chord =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(fromLat)) *
      Math.cos(toRadians(toLat)) *
      Math.sin(longitudeDelta / 2) ** 2
  return 2 * earth * Math.asin(Math.sqrt(chord))
}

const workplace = () => {
  const latitude = readNumber(process.env.WORKPLACE_LATITUDE)
  const longitude = readNumber(process.env.WORKPLACE_LONGITUDE)
  const radius =
    readNumber(process.env.WORKPLACE_RADIUS_METERS) ?? DEFAULT_RADIUS_METERS
  if (
    latitude === null ||
    longitude === null ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    radius <= 0
  ) {
    return null
  }
  return { latitude, longitude, radius }
}

export const resolveWorkplacePosition = (
  { latitude: rawLatitude, longitude: rawLongitude }: LocationBody,
  action: string
): { latitude: number; longitude: number } => {
  const latitude = readNumber(rawLatitude)
  const longitude = readNumber(rawLongitude)
  if (
    latitude === null ||
    longitude === null ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    const error = new Error(
      `Se necesita tu ubicación para registrar la ${action}`
    )
    error.status = 400
    throw error
  }
  const place = workplace()
  if (!place) {
    const error = new Error('El lugar de trabajo no está configurado')
    error.status = 503
    throw error
  }
  if (
    distanceMeters(latitude, longitude, place.latitude, place.longitude) >
    place.radius
  ) {
    const error = new Error(
      `Tienes que estar en el lugar de trabajo para registrar la ${action}`
    )
    error.status = 403
    throw error
  }
  return { latitude, longitude }
}

export const canPunch = (isAdmin: boolean | undefined, user: Pick<UserDocument, 'haveSchedule'>) => {
  if (isAdmin !== true || user?.haveSchedule === true) return true
  const error = new Error(
    'La asistencia es para el personal, no para administradores'
  )
  error.status = 403
  throw error
}

const assertCanPunch = async (userId: string, isAdmin: boolean | undefined) => {
  const user = await User.findById(userId).select('haveSchedule').lean()
  if (!user) {
    const error = new Error('Usuario no encontrado')
    error.status = 404
    throw error
  }
  canPunch(isAdmin, user)
}

export const readRecordPage = (query: AttendanceQuery = {}) => {
  const { page: rawPage = 1, from: rawFrom = '', to: rawTo = '' } = query
  const page = Number(rawPage)
  if (!Number.isSafeInteger(page * RECORD_PAGE_SIZE) || !Number.isInteger(page) || page < 1) {
    const error = new Error('La página debe ser un entero mayor que cero')
    error.status = 400
    throw error
  }
  const from = String(rawFrom).trim()
  const to = String(rawTo).trim()
  if ((from && isoDay(from) !== from) || (to && isoDay(to) !== to)) {
    const error = new Error('La fecha debe tener formato YYYY-MM-DD')
    error.status = 400
    throw error
  }
  if (from && to && from > to) {
    const error = new Error(
      'La fecha inicial no puede ser posterior a la final'
    )
    error.status = 400
    throw error
  }
  return { page, from, to }
}

export const getMyAttendanceData = async (userId: string, query: AttendanceQuery = {}) => {
  const paging = readRecordPage(query)
  await closeExpiredAttendance()
  const filter = { user: userId } as Record<string, unknown>
  if (paging.from || paging.to) {
    const dateFilter: { $gte?: string; $lte?: string } = {}
    if (paging.from) dateFilter.$gte = paging.from
    if (paging.to) dateFilter.$lte = paging.to
    filter.date = dateFilter
  }

  const [records, total, open, user] = await Promise.all([
    Attendance.find(filter as never)
      .select('date checkInAt checkOutAt closedAt')
      .sort({ checkInAt: -1, _id: -1 })
      .skip((paging.page - 1) * RECORD_PAGE_SIZE)
      .limit(RECORD_PAGE_SIZE)
      .lean(),
    Attendance.countDocuments(filter as never),
    Attendance.findOne({
      user: userId,
      checkOutAt: null,
      closedAt: null
    } as never).lean(),
    User.findById(userId).select('haveSchedule schedule').lean()
  ])

  return {
    records,
    open,
    workDay: worksToday(user),
    page: paging.page,
    limit: RECORD_PAGE_SIZE,
    total,
    hasNextPage: paging.page * RECORD_PAGE_SIZE < total
  }
}

export const getAttendanceDayData = async (isAdmin: boolean | undefined, date: string) => {
  if (isAdmin !== true) {
    const error = new Error('Acceso solo para administradores')
    error.status = 403
    throw error
  }
  if (!CLIENT_DATE.test(date) || isoDay(date) !== date) {
    const error = new Error('La fecha es requerida con formato YYYY-MM-DD')
    error.status = 400
    throw error
  }

  await closeExpiredAttendance()
  const [staff, records] = await Promise.all([
    User.find({ haveSchedule: true })
      .select(`${USER_FIELDS} schedule`)
      .sort({ username: 1 })
      .lean(),
    Attendance.find({
      date,
    } as never)
      .select('user date checkInAt checkOutAt closedAt')
      .populate('user', USER_FIELDS)
      .sort({ checkInAt: 1 })
      .lean()
  ])

  const present = new Set(
    records.map((record) => String(record.user?._id || ''))
  )
  const working = staff
    .filter((user) => worksOnDate(user, date) || present.has(String(user._id)))
    .map(({ _id, username, fullName }) => ({ _id, username, fullName }))

  return { date, staff: working, records }
}

export const checkInUser = async ({ userId, isAdmin, body = {} }: PunchInput) => {
  await assertCanPunch(userId, isAdmin)
  await closeExpiredAttendance()
  const position = resolveWorkplacePosition(body, 'entrada')
  await prepareAttendance()
  const open = await Attendance.findOne({
    user: userId,
    checkOutAt: null,
    closedAt: null
  } as never).lean()
  if (open) {
    const error = new Error(
      'Ya tienes una entrada abierta. Registra la salida primero.'
    )
    error.status = 409
    throw error
  }

  try {
    return await Attendance.create({
      user: userId,
      date: mexicoCityDate(),
      checkInAt: new Date(),
      latitude: position.latitude,
      longitude: position.longitude,
      checkOutAt: null
    })
  } catch (error) {
    const code = error instanceof Error ? (error as Error & { code?: number }).code : undefined
    if (code === 11000) {
      const conflict = new Error(
        'Ya tienes una entrada abierta. Registra la salida primero.'
      )
      conflict.status = 409
      throw conflict
    }
    throw error
  }
}

export const checkOutUser = async ({ userId, isAdmin, body = {} }: PunchInput) => {
  await assertCanPunch(userId, isAdmin)
  await closeExpiredAttendance()
  const open = await Attendance.findOne({
    user: userId,
    checkOutAt: null,
    closedAt: null
  } as never).lean()
  if (!open) {
    const error = new Error('No tienes una entrada abierta')
    error.status = 400
    throw error
  }

  resolveWorkplacePosition(body, 'salida')
  const record = await Attendance.findOneAndUpdate(
    { user: userId, checkOutAt: null, closedAt: null } as never,
    {
      $set: {
        checkOutAt: new Date()
      }
    },
    { returnDocument: 'after', sort: { checkInAt: -1 } } as never
  )
    .lean()

  if (!record) {
    const error = new Error('No tienes una entrada abierta')
    error.status = 400
    throw error
  }
  return record
}

export const closeExpiredAttendance = async (instant = new Date()) =>
  Attendance.updateMany(
    {
      date: { $lt: mexicoCityDate(instant) },
      checkOutAt: null,
      closedAt: null
    },
    { $set: { closedAt: instant } }
  )
