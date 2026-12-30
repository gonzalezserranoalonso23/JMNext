import CashVault from '../models/cashVault.model'
import { logError } from '../utils/logError'
import { httpError, type ApiResponse, type NativeRequest } from '../types'

const DENOMINATIONS = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5]

const todayMexico = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date())
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value
  return `${value('year')}-${value('month')}-${value('day')}`
}

const normalizeDenominations = (value: Record<string, unknown> = {}) =>
  Object.fromEntries(
    DENOMINATIONS.map((denomination) => {
      const quantity = Math.max(
        0,
        Math.floor(Number(value?.[denomination]) || 0)
      )
      return [String(denomination), quantity]
    })
  )

const totalOf = (denominations: Record<string, number>) =>
  DENOMINATIONS.reduce(
    (total, denomination) =>
      total + denomination * Number(denominations[String(denomination)] || 0),
    0
  )

const sendError = (res: ApiResponse, error: unknown) => {
  const normalized = httpError(error)
  if (!normalized.status) logError('cash-vault', normalized)
  return res.status(normalized.status || 500).json({
    message: normalized.status ? normalized.message : 'No se pudo procesar la caja fuerte'
  })
}

export const getCashVault = async (_req: NativeRequest, res: ApiResponse) => {
  try {
    const data = await CashVault.findOne({ date: todayMexico() })
      .populate('updatedBy', 'username fullName')
      .lean()
    return res.status(200).json(data || null)
  } catch (error) {
    return sendError(res, error)
  }
}

export const updateCashVault = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const rawDenominations = req.body?.denominations
    const denominations = normalizeDenominations(
      rawDenominations && typeof rawDenominations === 'object'
        ? rawDenominations as Record<string, unknown>
        : {}
    )
    const date = todayMexico()
    const data = await CashVault.findOneAndUpdate(
      { date },
      { $set: { denominations, total: totalOf(denominations), updatedBy: req.userId } },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    )
      .populate('updatedBy', 'username fullName')
      .lean()
    return res.status(200).json(data)
  } catch (error) {
    return sendError(res, error)
  }
}
