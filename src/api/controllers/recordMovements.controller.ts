import { isValidObjectId } from 'mongoose'
import RecordMovement, { RECORD_MOVEMENT_TYPES } from '../models/recordMovement.model'
import { logError } from '../utils/logError'
import type { ApiResponse, NativeRequest, RequestBody } from '../types'
import {
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  getPagination
} from '../utils/pagination'

const fail = (message: string) => Object.assign(new Error(message), { status: 400 })
const validDate = (value: unknown): string => {
  const date = String(value || '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(`${date}T00:00:00Z`))) {
    throw fail('La fecha debe tener formato YYYY-MM-DD')
  }
  return date
}

const todayMexico = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Mexico_City',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
  }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value
  return `${value('year')}-${value('month')}-${value('day')}`
}

const todayFilter = () => {
  const today = todayMexico()
  const [year, month, day] = today.split('-').map(Number)
  const start = new Date(Date.UTC(year, month - 1, day, 6, 0, 0))
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  return { $or: [{ date: today }, { createdAt: { $gte: start, $lt: end } }] }
}

const normalizePayload = (body: RequestBody = {}, dateOverride = todayMexico()) => {
  const type = String(body.type || '') as 'entrada' | 'salida'
  const date = validDate(dateOverride)
  const amount = Number(body.amount)
  const description = String(body.description || '').trim()
  if (!Object.values(RECORD_MOVEMENT_TYPES).some((movementType) => movementType === type)) {
    throw fail('El movimiento debe ser una entrada o una salida')
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw fail('El importe debe ser un número mayor que cero')
  }
  if (!description || description.length > 160) {
    throw fail('El concepto es requerido y no puede exceder 160 caracteres')
  }
  return {
    date,
    type,
    amount: Math.round((amount + Number.EPSILON) * 100) / 100,
    description,
    denominations: body.denominations as Record<string, number> || null
  }
}

const sendError = (res: ApiResponse, error: unknown, fallback: string) => {
  const status = error instanceof Error && error.status ? error.status : 500
  const message = error instanceof Error ? error.message : fallback
  if (status === 500) logError('record-movements', error)
  return res.status(status).json({
    message: status === 500 ? fallback : message
  })
}

export const getRecordMovements = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const pagination = getPagination(req.query)
    if (pagination.error) return res.status(400).json({ message: pagination.error })
    const filter: Record<string, unknown> = {}
    const from = String(req.query?.from || '').trim()
    const to = String(req.query?.to || '').trim()
    const summary = String(req.query?.summary || '') === '1'
    const isGlobalSummary = summary && !from && !to
    if (req.isAdmin !== true && !isGlobalSummary) Object.assign(filter, todayFilter())
    if (req.isAdmin === true && (from || to)) {
      if (from) validDate(from)
      if (to) validDate(to)
      if (from && to && from > to) return res.status(400).json({ message: 'La fecha inicial no puede ser posterior a la final' })
      filter.date = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) }
    }
    if (req.query?.type) {
      if (!Object.values(RECORD_MOVEMENT_TYPES).some((movementType) => movementType === String(req.query.type))) {
        return res.status(400).json({ message: 'El tipo de movimiento no es válido' })
      }
      filter.type = String(req.query.type)
    }
    if (summary) {
      const [total] = await RecordMovement.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            balance: {
              $sum: {
                $cond: [
                  { $eq: ['$type', 'entrada'] },
                  '$amount',
                  { $multiply: ['$amount', -1] }
                ]
              }
            }
          }
        }
      ])
      return res.status(200).json({ balance: total?.balance || 0 })
    }
    const report = req.query?.report === '1' && req.isAdmin === true
    const cursor = report ? String(req.query?.cursor || '') : ''
    if (cursor) {
      const match = /^(\d{1,15}|null):([a-f\d]{24})$/i.exec(cursor)
      if (!match) return res.status(400).json({ message: 'Cursor inválido' })
      const createdAt = match[1] === 'null' ? null : new Date(Number(match[1]))
      // With descending sort, legacy rows without a timestamp come last.
      filter.$or = [
        ...(createdAt ? [{ createdAt: { $lt: createdAt } }, { createdAt: null }] : []),
        { createdAt, _id: { $lt: match[2] } }
      ]
    }
    const query = RecordMovement.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .populate('createdBy', 'username fullName')
    if (!pagination.requested) {
      const data = await query.limit(501).lean()
      assertUnpaginatedResultLimit(data, 500)
      return res.status(200).json(data)
    }
    if (report) {
      const [records, totals] = await Promise.all([
        query.limit(pagination.limit + 1).lean(),
        !cursor
          ? RecordMovement.aggregate<{ entries: number; exits: number }>([
              { $match: filter },
              { $group: {
                _id: null,
                entries: { $sum: { $cond: [{ $eq: ['$type', 'entrada'] }, '$amount', 0] } },
                exits: { $sum: { $cond: [{ $eq: ['$type', 'salida'] }, '$amount', 0] } }
              } }
            ])
          : []
      ])
      const last = records[pagination.limit - 1]
      const nextCursor = records.length > pagination.limit
        ? `${last.createdAt?.getTime() ?? 'null'}:${last._id}`
        : null
      return res.status(200).json({
        data: records.slice(0, pagination.limit),
        nextCursor,
        ...(!cursor && {
          totals: totals[0] ?? { entries: 0, exits: 0 }
        })
      })
    }
    const [data, total] = await Promise.all([
      query.skip(pagination.skip).limit(pagination.limit).lean(),
      RecordMovement.countDocuments(filter)
    ])
    return res.status(200).json(createPaginatedResponse(data, total, pagination))
  } catch (error) {
    return sendError(res, error, 'No se pudieron cargar los movimientos')
  }
}

export const getRecordMovement = async (req: NativeRequest, res: ApiResponse) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await RecordMovement.findById(req.params.id)
      .populate('createdBy', 'username fullName')
      .lean()
    if (!data) return res.status(404).json({ message: 'Movimiento no encontrado' })
    return res.status(200).json(data)
  } catch (error) {
    return sendError(res, error, 'No se pudo cargar el movimiento')
  }
}

export const createRecordMovement = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const data = await RecordMovement.create({ ...normalizePayload(req.body), createdBy: req.userId })
    return res.status(201).json(data)
  } catch (error) {
    return sendError(res, error, 'No se pudo crear el movimiento')
  }
}

export const deleteRecordMovement = async (req: NativeRequest, res: ApiResponse) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'ID inválido' })
  try {
    const filter: Record<string, unknown> = { _id: req.params.id }
    if (req.isAdmin !== true) {
      filter.createdBy = req.userId
      Object.assign(filter, todayFilter())
    }
    const deleted = await RecordMovement.findOneAndDelete(filter)
    if (!deleted) return res.status(404).json({ message: 'Movimiento no encontrado' })
    return res.status(200).json({ message: 'Movimiento eliminado correctamente' })
  } catch (error) {
    return sendError(res, error, 'No se pudo eliminar el movimiento')
  }
}

export const updateRecordMovement = async (req: NativeRequest, res: ApiResponse) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'ID inválido' })
  try {
    const filter: Record<string, unknown> = { _id: req.params.id }
    if (req.isAdmin !== true) {
      filter.createdBy = req.userId
      Object.assign(filter, todayFilter())
    }
    const data = await RecordMovement.findOneAndUpdate(
      filter,
      normalizePayload(
        req.body,
        req.isAdmin === true && typeof req.body.date === 'string' ? req.body.date : todayMexico()
      ),
      { returnDocument: 'after', runValidators: true }
    ).populate('createdBy', 'username fullName').lean()
    if (!data) return res.status(404).json({ message: 'Movimiento no encontrado o no editable' })
    return res.status(200).json(data)
  } catch (error) {
    return sendError(res, error, 'No se pudo actualizar el movimiento')
  }
}
