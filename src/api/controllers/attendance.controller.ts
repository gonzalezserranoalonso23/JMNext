/**
 * Staff attendance. Base: /api/attendance (token)
 */
import {
  checkInUser,
  checkOutUser,
  getAttendanceDayData,
  getMyAttendanceData,
  mexicoCityDate,
  mexicoCityWeekday
} from '../services/attendance.service'
import { logError } from '../utils/logError'
import { httpError, type ApiResponse, type NativeRequest } from '../types'

export { mexicoCityDate, mexicoCityWeekday }

const sendError = (res: ApiResponse, error: unknown, fallback: string) => {
  const normalized = httpError(error)
  if (!normalized.status) logError('attendance', normalized)
  res.status(normalized.status || 500).json({
    message: normalized.status ? normalized.message : fallback
  })
}

const getMyAttendance = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const data = await getMyAttendanceData(req.userId, req.query)
    res.status(200).json(data)
  } catch (error) {
    sendError(res, error, 'Error al cargar la asistencia')
  }
}

const getAttendanceDay = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const date = String(req.query?.date || '').trim()
    const data = await getAttendanceDayData(req.isAdmin, date)
    res.status(200).json(data)
  } catch (error) {
    sendError(res, error, 'Error al cargar la asistencia del día')
  }
}

const checkIn = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const record = await checkInUser({
      userId: req.userId,
      isAdmin: req.isAdmin,
      body: req.body || {}
    })
    res.status(201).json(record)
  } catch (error) {
    sendError(res, error, 'Error al registrar la entrada')
  }
}

const checkOut = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const record = await checkOutUser({
      userId: req.userId,
      isAdmin: req.isAdmin,
      body: req.body || {}
    })
    res.status(200).json(record)
  } catch (error) {
    sendError(res, error, 'Error al registrar la salida')
  }
}

export { getMyAttendance, getAttendanceDay, checkIn, checkOut }
