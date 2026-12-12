import CashRegister from '../models/cashRegister.model'
import { isValidObjectId } from 'mongoose'
import {
  assertUnpaginatedResultLimit,
  createPaginatedResponse,
  getPagination
} from '../utils/pagination'

const DENOMINATIONS = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5]

const mexicoCityDate = (instant = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(instant)
  const value = (type) => parts.find((part) => part.type === type)?.value
  return `${value('year')}-${value('month')}-${value('day')}`
}

const badRequest = (message) => {
  const error = new Error(message)
  error.status = 400
  return error
}

const readMoney = (value, label) => {
  const number = Number(value ?? 0)
  if (!Number.isFinite(number) || number < 0) throw badRequest(`${label} no puede ser negativo`)
  return Math.round(number * 100) / 100
}

const normalizeDenominations = (raw = {}) => {
  const source = Array.isArray(raw)
    ? Object.fromEntries(raw.map((row) => [row.denomination, row.quantity]))
    : raw
  return DENOMINATIONS.map((denomination) => {
    const quantity = Number(source?.[denomination] ?? 0)
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw badRequest(`La cantidad de ${denomination} debe ser un entero no negativo`)
    }
    return { denomination, quantity }
  }).filter((row) => row.quantity > 0)
}

const totalOf = (rows = []) =>
  Math.round(rows.reduce((total, row) => total + row.denomination * row.quantity, 0) * 100) / 100

const movementTotals = (movements = []) => movements.reduce(
  (totals, movement) => {
    totals[movement.type === 'in' ? 'cashIn' : 'cashOut'] += Number(movement.amount || 0)
    return totals
  },
  { cashIn: 0, cashOut: 0 }
)

const withMovementTotals = (register) => ({
  ...register,
  ...movementTotals(register?.movements)
})

const sendError = (res, error, fallback) => {
  if (!error.status) console.error(error)
  res.status(error.status || 500).json({ message: error.status ? error.message : fallback })
}

export const getCurrentCashRegister = async (_req, res) => {
  try {
    const register = await CashRegister.findOne({ status: 'open' })
      .populate('openedBy', 'username fullName')
      .lean()
    res.status(200).json({ register: register ? withMovementTotals(register) : null })
  } catch (error) {
    sendError(res, error, 'No se pudo cargar la caja')
  }
}

export const openCashRegister = async (req, res) => {
  try {
    const openingDenominations = normalizeDenominations(req.body?.openingDenominations)
    const openingTotal = totalOf(openingDenominations)
    const existing = await CashRegister.findOne({ status: 'open' }).lean()
    if (existing) {
      const error = new Error('Ya existe una caja abierta')
      error.status = 409
      throw error
    }
    const register = await CashRegister.create({
      date: mexicoCityDate(),
      openedBy: req.userId,
      openedAt: new Date(),
      openingDenominations,
      openingTotal
    })
    res.status(201).json(withMovementTotals(register))
  } catch (error) {
    if (error?.code === 11000) error.status = 409
    sendError(res, error, 'No se pudo abrir la caja')
  }
}

export const addCashMovement = async (req, res) => {
  try {
    const type = String(req.body?.type || '')
    if (!['in', 'out'].includes(type)) throw badRequest('El movimiento debe ser una entrada o salida')
    const concept = String(req.body?.concept || '').trim()
    if (!concept) throw badRequest('El concepto es requerido')
    const amount = readMoney(req.body?.amount, 'El importe')
    if (amount <= 0) throw badRequest('El importe debe ser mayor que cero')
    const register = await CashRegister.findOneAndUpdate(
      { status: 'open' },
      { $push: { movements: { type, concept, amount, notes: String(req.body?.notes || '').trim(), createdBy: req.userId } } },
      { returnDocument: 'after', new: true }
    ).populate('movements.createdBy', 'username fullName').lean()
    if (!register) {
      const error = new Error('No hay una caja abierta')
      error.status = 409
      throw error
    }
    res.status(201).json(register)
  } catch (error) {
    sendError(res, error, 'No se pudo registrar el movimiento')
  }
}

export const getCashHistory = async (req, res) => {
  try {
    const pagination = getPagination(req.query)
    if (pagination.error) {
      return res.status(400).json({ message: pagination.error })
    }

    const filter: any = { status: 'closed' }
    const from = String(req.query?.from || '').trim()
    const to = String(req.query?.to || '').trim()
    if (from || to) filter.date = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) }

    const query = CashRegister.find(filter)
      .populate('openedBy closedBy', 'username fullName')
      .sort({ date: -1, closedAt: -1 })
    if (!pagination.requested) {
      const registers = await query.limit(501).lean()
      assertUnpaginatedResultLimit(registers, 500)
      return res.status(200).json(registers.map(withMovementTotals))
    }

    const [registers, total] = await Promise.all([
      query.skip(pagination.skip).limit(pagination.limit).lean(),
      CashRegister.countDocuments(filter)
    ])
    return res
      .status(200)
      .json(
        createPaginatedResponse(
          registers.map(withMovementTotals),
          total,
          pagination
        )
      )
  } catch (error) {
    sendError(res, error, 'No se pudo cargar el historial de caja')
  }
}

export const deleteLatestCashRegister = async (req, res) => {
  const expectedId = String(req.body?.id || '')
  if (!isValidObjectId(expectedId) || req.body?.confirm !== true) {
    return res.status(400).json({
      message: 'Se requiere el ID del último cierre y confirmación explícita'
    })
  }

  try {
    const latest = await CashRegister.findOne({ status: 'closed' })
      .sort({ date: -1, closedAt: -1 })
      .select('_id')
      .lean()
    if (!latest) {
      return res.status(404).json({ message: 'No hay cierres de caja para borrar' })
    }
    if (String(latest._id) !== expectedId) {
      return res.status(409).json({
        message: 'El último cierre cambió. Actualiza el historial antes de borrar.'
      })
    }

    const deleted = await CashRegister.findOneAndDelete({
      _id: expectedId,
      status: 'closed'
    }).lean()
    if (!deleted) {
      return res.status(409).json({
        message: 'El cierre ya no existe. Actualiza el historial.'
      })
    }

    return res.status(200).json({ deletedId: String(deleted._id) })
  } catch (error) {
    console.error('No se pudo borrar el último cierre de caja:', error)
    return res.status(500).json({ message: 'No se pudo borrar el cierre de caja' })
  }
}

export const closeCashRegister = async (req, res) => {
  try {
    const register = await CashRegister.findOne({ _id: req.params.id, status: 'open' })
    if (!register) {
      const error = new Error('No hay una caja abierta con ese identificador')
      error.status = 404
      throw error
    }
    const body = req.body || {}
    const closingDenominations = normalizeDenominations(body.closingDenominations)
    const cashSales = readMoney(body.cashSales, 'Las ventas en efectivo')
    const totals = movementTotals(register.movements)
    const hasMovements = (register.movements || []).length > 0
    const cashIn = hasMovements ? totals.cashIn : readMoney(body.cashIn, 'Las entradas')
    const cashOut = hasMovements ? totals.cashOut : readMoney(body.cashOut, 'Las salidas')
    const closingTotal = totalOf(closingDenominations)
    const expectedTotal = Math.round((register.openingTotal + cashSales + cashIn - cashOut) * 100) / 100
    const difference = Math.round((closingTotal - expectedTotal) * 100) / 100
    Object.assign(register, {
      cashSales, cashIn, cashOut, closingDenominations, closingTotal,
      expectedTotal, difference, closedBy: req.userId, closedAt: new Date(), status: 'closed'
    })
    await register.save()
    res.status(200).json(register)
  } catch (error) {
    sendError(res, error, 'No se pudo cerrar la caja')
  }
}
