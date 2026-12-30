import { afterEach, describe, expect, it, vi } from 'vitest'
import { markPaymentPaid, savePayment } from './payroll.controller'
// import { saveHourType } from './payroll.controller'
import User from '../models/users.model'
import TypeSalaryHour from '../models/typeSalaryHour.model'
import PaymentHistory from '../models/paymentHistory.model'
import mongoose from 'mongoose'

const line = { type_salary_hour: '507f1f77bcf86cd799439012', hours: 2.5, amount: 125 }
const valid = { user: '507f1f77bcf86cd799439011', periodStart: '2026-12-01', periodEnd: '2026-12-03', items: [line] }
const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() })
afterEach(() => vi.restoreAllMocks())

describe('payment validation and persistence', () => {
  it('returns a validation error as 400 instead of 500', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue({ _id: valid.user } as any)
    vi.spyOn(TypeSalaryHour, 'exists').mockResolvedValue({ _id: line.type_salary_hour } as any)
    const error = new mongoose.Error.ValidationError()
    error.addError('items.0.hours', new mongoose.Error.ValidatorError({ message: 'La cantidad de horas no es válida' }))
    vi.spyOn(PaymentHistory, 'create').mockRejectedValue(error)
    const res = response()
    await savePayment({ params: {}, body: valid }, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({ message: 'La cantidad de horas no es válida' })
  })
  it.each([
    ...[{ hours: 0 }, { hours: -1 }, { hours: '2' }, { amount: -1 }, { amount: null }, { amount: Infinity }, { type_salary_hour: 'invalid' }].map((patch) => ({ items: [{ ...line, ...patch }] })),
    { items: [] }, { items: [null] }, { user: 'invalid' },
    { periodStart: '' }, { periodEnd: '2026-11-30' }, { periodStart: '2026-02-30' }
  ])('rejects invalid fields %j', async (patch) => {
    const create = vi.spyOn(PaymentHistory, 'create')
    const res = response()
    await savePayment({ params: {}, body: { ...valid, ...patch } }, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects nonexistent references', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue(null)
    vi.spyOn(TypeSalaryHour, 'exists').mockResolvedValue({ _id: line.type_salary_hour } as any)
    const res = response()
    await savePayment({ params: {}, body: valid }, res)
    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('stores both hour types in one payment and calculates the total instead of trusting the client', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue({ _id: valid.user } as any)
    vi.spyOn(TypeSalaryHour, 'exists').mockResolvedValue({ _id: line.type_salary_hour } as any)
    const create = vi.spyOn(PaymentHistory, 'create').mockResolvedValue({ _id: 'payment' } as any)
    const items = [line, { type_salary_hour: '507f1f77bcf86cd799439013', hours: 2, amount: 200 }]
    await savePayment({ params: {}, body: { ...valid, items, amount: 999 } }, response())
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ ...valid, items, amount: 325, status: 'pendiente' }))
    expect(create.mock.calls[0][0].paidAt).toBeInstanceOf(Date)
    expect(TypeSalaryHour.exists).toHaveBeenCalledWith({ _id: items[1].type_salary_hour })
  })

  it('rejects a missing type in a later item', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue({ _id: valid.user } as any)
    vi.spyOn(TypeSalaryHour, 'exists').mockResolvedValueOnce({ _id: line.type_salary_hour } as any).mockResolvedValueOnce(null)
    const res = response()
    await savePayment({ params: {}, body: { ...valid, items: [line, { ...line, type_salary_hour: '507f1f77bcf86cd799439013' }] } }, res)
    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('sums cents accurately and upgrades an old payment on edit', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue({ _id: valid.user } as any)
    vi.spyOn(TypeSalaryHour, 'exists').mockResolvedValue({ _id: line.type_salary_hour } as any)
    const update = vi.spyOn(PaymentHistory, 'findByIdAndUpdate').mockResolvedValue({} as any)
    const items = [{ ...line, amount: 0.1 }, { ...line, amount: 0.2 }]
    await savePayment({ params: { id: valid.user }, body: { ...valid, items } }, response())
    expect(update).toHaveBeenCalledWith(valid.user, { $set: expect.objectContaining({ ...valid, items, amount: 0.3 }), $unset: { type_salary_hour: '', hours: '' } }, expect.anything())
    expect(update.mock.calls[0][1].$set.paidAt).toBeInstanceOf(Date)
  })

  it('marks a payment as paid', async () => {
    const update = vi.spyOn(PaymentHistory, 'findByIdAndUpdate').mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: valid.user, status: 'pagado' }) } as any)
    const res = response()
    await markPaymentPaid({ params: { id: valid.user } }, res)
    expect(update).toHaveBeenCalledWith(valid.user, { $set: { status: 'pagado' } }, expect.anything())
    expect(res.status).toHaveBeenCalledWith(200)
  })

  /* Administración de tarifas pausada junto con su controlador.
  it('rejects blank types and negative rates', async () => {
    for (const body of [{ type: ' ', amout: 10 }, { type: 'Extra', amout: -1 }]) {
      const res = response()
      await saveHourType({ params: {}, body }, res)
      expect(res.status).toHaveBeenCalledWith(400)
    }
  })
  */
})
