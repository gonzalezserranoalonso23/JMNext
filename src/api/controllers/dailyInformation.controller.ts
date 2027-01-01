/**
 * Daily sales summary. Base: /api/daily-information (token)
 *
 * GET    /     -> query { date } one day, or { page, limit, search, from, to } a page.
 *                 Without them, the full list.
 * GET    /:id  -> one row. params { id }
 * POST   /     -> { date, cashSales, cardSales, totalSales, totalTransactions }
 * PUT    /:id  -> params { id }, same body as POST
 * DELETE /:id  -> params { id }, full access only
 */
import { isoDay } from '../../utils/dateDisplay'
import DailyInformation from '../models/dailyInformation.model'
import { isValidObjectId } from 'mongoose'
import { logError } from '../utils/logError'
import {
  accentInsensitiveRegex,
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  getPagination
} from '../utils/pagination'
import { httpError, type ApiResponse, type NativeRequest, type RequestBody } from '../types'

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/

interface DailyInformationInput {
  date?: string
  cashSales?: unknown
  cardSales?: unknown
  totalTransactions?: unknown
}

const normalizeDailyPayload = (body: DailyInformationInput = {}) => {
  const date = isoDay(body.date)
  if (!date || typeof body.date !== 'string' || !/^(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})$/.test(body.date)) {
    throw Object.assign(new Error('Fecha de ventas inválida'), { status: 400 })
  }
  const cashSales = Number(body.cashSales)
  const cardSales = Number(body.cardSales)
  const totalTransactions = Number(body.totalTransactions)
  if (![cashSales, cardSales, totalTransactions].every(Number.isFinite) ||
    cashSales < 0 || cardSales < 0 || totalTransactions < 0 ||
    !Number.isSafeInteger(totalTransactions) ||
    !Number.isSafeInteger(Math.round((cashSales + cardSales) * 100)) ||
    [body.cashSales, body.cardSales, body.totalTransactions].some((value) =>
      typeof value !== 'number' && (typeof value !== 'string' || !value.trim())
    )) {
    const error = new Error('Las ventas y transacciones deben ser valores válidos no negativos')
    error.status = 400
    throw error
  }
  return {
    date,
    cashSales,
    cardSales,
    totalSales: Math.round((cashSales + cardSales) * 100) / 100,
    totalTransactions
  }
}

const dateKeys = (value: unknown): string[] => {
  const iso = String(value || '').trim()
  const match = ISO_DAY.exec(iso)
  if (!match) return [iso]
  const [, year, month, day] = match
  return [
    iso,
    `${day}/${month}/${year}`,
    `${Number(day)}/${Number(month)}/${year}`
  ]
}

const getDailyInformations = async (req: NativeRequest, res: ApiResponse) => {
  const query = req.query || {}

  try {
    if (query.date) {
      const row = await DailyInformation.findOne({
        date: { $in: dateKeys(query.date) }
      }).sort({ _id: -1 }).lean()
      return res.status(200).json(row)
    }

    const pagination = getPagination(query)
    if (pagination.error) {
      return res.status(400).json({ message: pagination.error })
    }

    const search = String(query.search || '').trim()
    const from = String(query.from || '').trim()
    const to = String(query.to || '').trim()
    if ((from && isoDay(from) !== from) || (to && isoDay(to) !== to) || (from && to && from > to)) {
      return res.status(400).json({ message: 'Rango de fechas inválido' })
    }
    const filter: RequestBody = search
      ? { date: { $regex: accentInsensitiveRegex(search), $options: 'i' } }
      : {}
    if (from || to) {
      filter.date = {
        ...(filter.date && typeof filter.date === 'object' ? filter.date : {}),
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lte: to } : {})
      }
    }
    const listed = () =>
      DailyInformation.find(filter).sort({ date: -1, _id: -1 })

    if (!pagination.requested) {
      const data = await listed().limit(501).lean()
      assertUnpaginatedResultLimit(data, 500)
      return res.status(200).json(data)
    }

    const [data, total] = await Promise.all([
      listed().skip(pagination.skip).limit(pagination.limit).lean(),
      DailyInformation.countDocuments(filter)
    ])
    return res
      .status(200)
      .json(createPaginatedResponse(data, total, pagination))
  } catch (error) {
    const normalized = httpError(error)
    if (normalized.status) {
      return res.status(normalized.status).json({ message: normalized.message })
    }
    logError('daily-information.list', error)
    return res.status(500).json({
      message: 'Hubo un error al cargar las informaciones diarias!'
    })
  }
}

const getDailyInformation = (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  return DailyInformation.findById(id)
    .lean()
    .then((data) => {
      if (!data)
        return res
          .status(404)
          .json({ message: 'Información diaria no encontrada' })
      res.status(200).json(data)
    })
    .catch((error) => {
      logError('daily-information.get', error)
      res.status(500).json({
        message: 'Hubo un error al cargar la información diaria!'
      })
    })
}

const createDailyInformation = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const data = await DailyInformation.create(normalizeDailyPayload(req.body as DailyInformationInput))
    return res.status(201).json(data)
  } catch (error) {
    logError('daily-information.create', error)
    const normalized = httpError(error)
    return res.status(normalized.status || 500).json({
      message: normalized.status ? normalized.message : 'Ha ocurrido un error al crear la información diaria '
    })
  }
}

const updateDailyInformation = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  try {
    const data = await DailyInformation.findOneAndUpdate(
      { _id: id },
      normalizeDailyPayload(req.body as DailyInformationInput),
      { returnDocument: 'after', runValidators: true }
    ).lean()
    if (!data) return res.status(404).json({ message: 'Información diaria no encontrada' })
    return res.status(200).json(data)
  } catch (error) {
    logError('daily-information.update', error)
    const normalized = httpError(error)
    return res.status(normalized.status || 500).json({
      message: normalized.status ? normalized.message : 'Ha ocurrido un error al actualizar la información diaria'
    })
  }
}

const deleteDailyInformation = (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id))
    return res.status(400).json({ message: 'ID inválido' })
  return DailyInformation.findOneAndDelete({ _id: id })
    .then((data) => {
      if (!data)
        return res
          .status(404)
          .json({ message: 'Información diaria no encontrada' })
      res
        .status(200)
        .json({ message: 'Información diaria eliminada exitosamente' })
    })
    .catch((error) => {
      logError('daily-information.delete', error)
      res.status(500).json({
        message: 'Ha ocurrido un error al eliminar la información diaria'
      })
    })
}

export {
  getDailyInformation,
  getDailyInformations,
  createDailyInformation,
  updateDailyInformation,
  deleteDailyInformation
}
