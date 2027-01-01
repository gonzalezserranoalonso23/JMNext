import { isValidObjectId } from 'mongoose'
import TypeSalaryHour from '../models/typeSalaryHour.model'
import PaymentHistory from '../models/paymentHistory.model'
import { paymentDay, paymentDayExpression } from '../services/paymentVisibility.service'
import User from '../models/users.model'
import { createPaginatedResponse, getPagination } from '../utils/pagination'
import { normalizeError } from '../middleware/handleErrors'
import { logError } from '../utils/logError'
import type { ApiResponse, NativeRequest, RequestBody } from '../types'

const failure = (res: ApiResponse, error: unknown) => {
  const normalized = normalizeError(error)
  if (normalized.status >= 500) logError('payroll', error)
  return res.status(normalized.status).json({
    message: normalized.status >= 500 ? 'No se pudo completar la operación' : normalized.message
  })
}

const validNumber = (value: unknown, positive = false) =>
  typeof value === 'number' && Number.isFinite(value) &&
  (positive ? value > 0 : value >= 0)

export const getHourTypes = async (_req: NativeRequest, res: ApiResponse) => {
  try {
    return res.json(await TypeSalaryHour.find().sort({ type: 1 }).lean())
  } catch (error) { return failure(res, error) }
}

export const saveHourType = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  const { type, amout } = req.body as { type?: unknown; amout?: unknown }
  if (id && !isValidObjectId(id)) return res.status(400).json({ message: 'ID inválido' })
  if (typeof type !== 'string' || !type.trim() || !validNumber(amout)) {
    return res.status(400).json({ message: 'Indica un tipo de hora y una tarifa válida no negativa' })
  }
  try {
    const body = { type: type.trim(), amout: amout as number }
    const data = id
      ? await TypeSalaryHour.findByIdAndUpdate(id, body, { returnDocument: 'after', runValidators: true })
      : await TypeSalaryHour.create(body)
    if (!data) return res.status(404).json({ message: 'Tipo de hora no encontrado' })
    return res.status(id ? 200 : 201).json(data)
  } catch (error) { return failure(res, error) }
}

export const getMyPayments = async (req: NativeRequest, res: ApiResponse) => {
  res.setHeader('Cache-Control', 'private, no-store')
  const pagination = getPagination({ page: req.query?.page ?? 1, limit: 5 })
  if (!pagination.requested) return res.status(400).json({ message: pagination.error })
  try {
    const salaried = await User.exists({ _id: req.userId, salary: { $gt: 0 } })
    if (!salaried) return res.status(403).json({ message: 'Se requiere un salario asignado' })

    const payments = await PaymentHistory.find({
      user: req.userId,
      // Older pending records used paidAt for the registration date.
      $expr: { $lte: [
        { $dateToString: {
          ...paymentDayExpression.$dateToString,
          date: { $ifNull: ['$paidAt', '$registeredAt'] },
          onNull: '9999-12-31'
        } },
        paymentDay(new Date())
      ] }
    })
      .select('periodStart periodEnd amount status registeredAt paidAt')
      .sort({ _id: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit + 1)
      .lean()
    return res.json({
      data: payments.slice(0, pagination.limit),
      hasNextPage: payments.length > pagination.limit
    })
  } catch (error) { return failure(res, error) }
}

export const getPayments = async (req: NativeRequest, res: ApiResponse) => {
  const pagination = getPagination({ ...req.query, page: req.query?.page ?? 1 })
  if (pagination.error) return res.status(400).json({ message: pagination.error })
  if (!pagination.requested) return res.status(400).json({ message: 'La paginación es requerida' })
  try {
    const [payments, total] = await Promise.all([
      PaymentHistory.find().sort({ _id: -1 })
        .skip(pagination.skip).limit(pagination.limit)
        .populate('user', 'username fullName')
        .populate('type_salary_hour', 'type amout')
        .populate('items.type_salary_hour', 'type amout').lean(),
      PaymentHistory.countDocuments()
    ])
    const data = payments.map((payment) => ({ ...payment, status: payment.status || 'pendiente' }))
    return res.json(createPaginatedResponse(data, total, pagination))
  } catch (error) { return failure(res, error) }
}

const validDay = (value: unknown) => typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value

export const savePayment = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as RequestBody
  const { user, items, periodStart, periodEnd } = body
  if ((id && !isValidObjectId(id)) || typeof user !== 'string' ||
    !isValidObjectId(user)) {
    return res.status(400).json({ message: 'Selecciona un usuario válido' })
  }
  const startDay = typeof periodStart === 'string' ? periodStart : ''
  const endDay = typeof periodEnd === 'string' ? periodEnd : ''
  if (!validDay(startDay) || !validDay(endDay) || endDay < startDay) {
    return res.status(400).json({ message: 'Indica un período válido: el día final no puede ser anterior al inicial' })
  }
  if (!Array.isArray(items) || !items.length || items.some((item) =>
    !item || typeof item.type_salary_hour !== 'string' || !isValidObjectId(item.type_salary_hour) ||
    !validNumber(item.hours, true) || !validNumber(item.amount))) {
    return res.status(400).json({ message: 'Agrega horas mayores que cero, tipo de hora y monto no negativo en cada concepto' })
  }
  if (!Array.isArray(items)) return res.status(400).json({ message: 'Agrega al menos un concepto' })
  const normalizedItems = items.map((item) => ({
    type_salary_hour: item.type_salary_hour,
    hours: item.hours,
    amount: Math.round((item.amount + Number.EPSILON) * 100) / 100
  }))
  const cents = normalizedItems.reduce((sum, item) => sum + Math.round(item.amount * 100), 0)
  if (!Number.isSafeInteger(cents)) {
    return res.status(400).json({ message: 'El monto total es demasiado grande' })
  }
  try {
    const references = await Promise.all([
      User.exists({ _id: user }),
      ...[...new Set<string>(items.map((item) => item.type_salary_hour))].map((typeId) => TypeSalaryHour.exists({ _id: typeId }))
    ])
    if (references.some((reference) => !reference)) {
      return res.status(400).json({ message: 'El usuario o tipo de hora ya no existe' })
    }
    const paymentBody = { user, periodStart: startDay, periodEnd: endDay, items: normalizedItems, amount: cents / 100 }
    const data = id
      ? await PaymentHistory.findByIdAndUpdate(id, { $set: paymentBody, $unset: { type_salary_hour: '', hours: '' } }, { returnDocument: 'after', runValidators: true })
      : await PaymentHistory.create({ ...paymentBody, status: 'pendiente', registeredAt: new Date() })
    if (!data) return res.status(404).json({ message: 'Pago no encontrado' })
    return res.status(id ? 200 : 201).json(data)
  } catch (error) { return failure(res, error) }
}

export const markPaymentPaid = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id)) return res.status(400).json({ message: 'ID inválido' })
  try {
    const confirmed = await PaymentHistory.findOneAndUpdate(
      { _id: id, status: { $ne: 'pagado' } },
      { $set: { status: 'pagado', paidAt: new Date() } },
      { returnDocument: 'after', runValidators: true }
    ).lean()
    const data = confirmed ?? await PaymentHistory.findById(id).lean()
    if (!data) return res.status(404).json({ message: 'Pago no encontrado' })
    return res.status(200).json(data)
  } catch (error) { return failure(res, error) }
}

export const deletePayment = async (req: NativeRequest, res: ApiResponse) => {
  const { id } = req.params
  if (!isValidObjectId(id)) return res.status(400).json({ message: 'ID inválido' })
  try {
    const deleted = await PaymentHistory.findByIdAndDelete(id)
    if (!deleted) return res.status(404).json({ message: 'Pago no encontrado' })
    return res.status(204).end()
  } catch (error) { return failure(res, error) }
}
