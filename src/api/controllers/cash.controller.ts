import { isValidObjectId } from 'mongoose'
import CashRegister from '../models/cashRegister.model'
import {
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  getPagination
} from '../utils/pagination'
import { countedTotal, DENOMINATIONS } from '@/utils/cash'
import { logError } from '../utils/logError'

const badRequest = (message) => Object.assign(new Error(message), { status: 400 })

const readMoney = (value, label) => {
  if (value === undefined || value === null || value === '') {
    throw badRequest(`${label} es requerido`)
  }
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount < 0) {
    throw badRequest(`${label} debe ser un importe válido no negativo`)
  }
  return Math.round(amount * 100) / 100
}

const totalFromDenominations = (denominations) =>
  Math.round(
    (countedTotal(DENOMINATIONS, denominations) + Number.EPSILON) * 100
  ) / 100

const normalizeDenominations = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw badRequest('Las denominaciones deben enviarse como un objeto')
  }

  return Object.entries(raw).reduce((result, [key, value]) => {
    const denomination = Number(key)
    const quantity = Number(value)
    if (
      !DENOMINATIONS.includes(denomination) ||
      value === null ||
      value === '' ||
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      throw badRequest('Las denominaciones o cantidades no son válidas')
    }
    if (quantity > 0) result[String(denomination)] = quantity
    return result
  }, {})
}

const mexicoDateBoundary = (value, nextDay = false) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const [, yearText, monthText, dayText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const boundary = new Date(Date.UTC(year, month - 1, day, 6))
  if (
    boundary.getUTCFullYear() !== year ||
    boundary.getUTCMonth() !== month - 1 ||
    boundary.getUTCDate() !== day
  ) {
    return null
  }
  if (nextDay) boundary.setUTCDate(boundary.getUTCDate() + 1)
  return boundary
}

const sendError = (res, error, fallback) => {
  if (!error.status) logError('cash', error)
  res
    .status(error.status || 500)
    .json({ message: error.status ? error.message : fallback })
}

export const getCurrentCashRegister = async (_req, res) => {
  try {
    const register = await CashRegister.findOne({ isOpen: true })
      .populate('openedBy closedBy', 'username fullName')
      .lean()
    return res.status(200).json({ register: register || null })
  } catch (error) {
    return sendError(res, error, 'No se pudo cargar la caja')
  }
}

export const openCashRegister = async (req, res) => {
  try {
    const openingDenominations = normalizeDenominations(
      req.body?.openingDenominations
    )
    const YompRegisterOpened = readMoney(
      req.body?.YompRegisterOpened,
      'El importe Yomp de apertura'
    )
    const existing = await CashRegister.findOne({ isOpen: true })
      .select('_id')
      .lean()
    if (existing) {
      return res.status(409).json({ message: 'Ya existe una caja abierta' })
    }

    const register = await CashRegister.create({
      openAt: new Date(),
      openingDenominations,
      OpenAmount: totalFromDenominations(openingDenominations),
      YompRegisterOpened,
      isOpen: true,
      openedBy: req.userId
    })
    return res.status(201).json(register)
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'Ya existe una caja abierta' })
    }
    return sendError(res, error, 'No se pudo abrir la caja')
  }
}

export const getCashHistory = async (req, res) => {
  try {
    const pagination = getPagination(req.query)
    if (pagination.error) {
      return res.status(400).json({ message: pagination.error })
    }

    const filter: Record<string, any> = { isOpen: false }
    const from = String(req.query?.from || '').trim()
    const to = String(req.query?.to || '').trim()
    if (from || to) {
      const start = from ? mexicoDateBoundary(from) : null
      const end = to ? mexicoDateBoundary(to, true) : null
      if ((from && !start) || (to && !end)) {
        return res.status(400).json({ message: 'El rango de fechas no es válido' })
      }
      filter.openAt = {
        ...(start ? { $gte: start } : {}),
        ...(end ? { $lt: end } : {})
      }
    }

    const query = CashRegister.find(filter)
      .populate('openedBy closedBy', 'username fullName')
      .sort({ openAt: -1, closeAt: -1 })
    if (!pagination.requested) {
      const registers = await query.limit(501).lean()
      assertUnpaginatedResultLimit(registers, 500)
      return res.status(200).json(registers)
    }

    const [registers, total] = await Promise.all([
      query.skip(pagination.skip).limit(pagination.limit).lean(),
      CashRegister.countDocuments(filter)
    ])
    return res
      .status(200)
      .json(createPaginatedResponse(registers, total, pagination))
  } catch (error) {
    return sendError(res, error, 'No se pudo cargar el historial de caja')
  }
}

export const deleteCashHistoryRecord = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'ID de caja inválido' })
    }

    const deleted = await CashRegister.findOneAndDelete({
      _id: req.params.id,
      isOpen: false
    })
    if (!deleted) {
      return res.status(404).json({ message: 'Registro de caja no encontrado' })
    }
    return res
      .status(200)
      .json({ message: 'Registro de caja eliminado correctamente' })
  } catch (error) {
    return sendError(res, error, 'No se pudo eliminar el registro de caja')
  }
}

export const closeCashRegister = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'ID de caja inválido' })
    }

    const closingDenominations = normalizeDenominations(
      req.body?.closingDenominations
    )
    const YompRegisterClosed = readMoney(
      req.body?.YompRegisterClosed,
      'El importe Yomp de cierre'
    )
    const register = await CashRegister.findOneAndUpdate(
      { _id: req.params.id, isOpen: true },
      {
        $set: {
          closeAt: new Date(),
          closingDenominations,
          ClosedAmount: totalFromDenominations(closingDenominations),
          YompRegisterClosed,
          closedBy: req.userId,
          isOpen: false
        }
      },
      { returnDocument: 'after', new: true, runValidators: true }
    )
      .populate('openedBy closedBy', 'username fullName')
      .lean()

    if (!register) {
      return res.status(404).json({ message: 'No hay una caja abierta con ese ID' })
    }
    return res.status(200).json(register)
  } catch (error) {
    return sendError(res, error, 'No se pudo cerrar la caja')
  }
}
