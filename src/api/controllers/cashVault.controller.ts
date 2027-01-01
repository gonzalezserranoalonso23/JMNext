import CashVault from '../models/cashVault.model'
import { logError } from '../utils/logError'
import { isRecord, httpError, type ApiResponse, type NativeRequest } from '../types'

import { DENOMINATIONS, countedTotal } from '../../utils/cash'
import { todayMexicoCity } from '../../utils/dateDisplay'

const conflict = (res: ApiResponse) => res.status(409).json({
  message: 'El conteo cambió o corresponde a otro día. Recarga antes de guardar.'
})

const sendError = (res: ApiResponse, error: unknown) => {
  const normalized = httpError(error)
  if (!normalized.status) logError('cash-vault', normalized)
  return res.status(normalized.status || 500).json({
    message: normalized.status ? normalized.message : 'No se pudo procesar la caja fuerte'
  })
}

export const getCashVault = async (_req: NativeRequest, res: ApiResponse) => {
  try {
    const data = await CashVault.findOne({ date: todayMexicoCity() })
      .populate('updatedBy', 'username fullName')
      .lean()
    return res.status(200).json(data || null)
  } catch (error) {
    return sendError(res, error)
  }
}

export const updateCashVault = async (req: NativeRequest, res: ApiResponse) => {
  try {
    const { denominations: raw, date, expectedUpdatedAt } = req.body
    if (date !== todayMexicoCity()) return conflict(res)
    if (!isRecord(raw) || !Object.keys(raw).length ||
        Object.keys(raw).some((key) => !DENOMINATIONS.some((n) => String(n) === key))) {
      return res.status(400).json({ message: 'Conteo inválido' })
    }
    const denominations: Record<string, number> = {}
    for (const denomination of DENOMINATIONS) {
      const value = raw[denomination] === undefined ? 0 : raw[denomination]
      if ((typeof value !== 'number' && typeof value !== 'string') ||
          !Number.isSafeInteger(Number(value)) || Number(value) < 0) {
        return res.status(400).json({ message: 'Usa cantidades enteras no negativas' })
      }
      denominations[denomination] = Number(value)
    }
    const total = countedTotal(DENOMINATIONS, denominations)
    if (!Number.isSafeInteger(total * 100)) return res.status(400).json({ message: 'Total fuera de rango' })
    const creating = expectedUpdatedAt === null
    if (!creating && (typeof expectedUpdatedAt !== 'string' || !Number.isFinite(Date.parse(expectedUpdatedAt)))) {
      return res.status(400).json({ message: 'Versión de conteo inválida' })
    }
    const data = await CashVault.findOneAndUpdate(
      { date, updatedAt: creating ? { $exists: false } : new Date(String(expectedUpdatedAt)) },
      { $set: { denominations, total, updatedBy: req.userId } },
      { upsert: creating, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    )
      .populate('updatedBy', 'username fullName')
      .lean()
    if (!data) return conflict(res)
    return res.status(200).json(data)
  } catch (error) {
    if (httpError(error).code === 11000) return conflict(res)
    return sendError(res, error)
  }
}
