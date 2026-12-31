import { afterEach, describe, expect, it, vi } from 'vitest'
import mongoose, { Types } from 'mongoose'
import { deletePayment, markPaymentPaid, savePayment } from './payroll.controller'
import User from '../models/users.model'
import TypeSalaryHour from '../models/typeSalaryHour.model'
import PaymentHistory from '../models/paymentHistory.model'
import type { ApiResponse, NativeRequest, RequestBody } from '../types'

const line = {
  type_salary_hour: '507f1f77bcf86cd799439012',
  hours: 2.5,
  amount: 125
}
const valid = {
  user: '507f1f77bcf86cd799439011',
  periodStart: '2026-12-01',
  periodEnd: '2026-12-03',
  items: [line]
}

const response = () => {
  const value = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    end: vi.fn(),
    setHeader: vi.fn(),
    redirect: vi.fn(),
    headersSent: false
  }
  return value satisfies ApiResponse
}

const request = (
  params: Record<string, string>,
  body: RequestBody = {}
): NativeRequest => ({
  method: 'POST',
  url: '/api/payment-history',
  headers: {},
  body,
  query: {},
  params,
  user: { id: valid.user, sv: 'test' },
  userId: valid.user,
  isAdmin: true
})

const paymentDocument = (status: 'pendiente' | 'pagado' = 'pendiente') =>
  new PaymentHistory({
    user: new Types.ObjectId(valid.user),
    periodStart: valid.periodStart,
    periodEnd: valid.periodEnd,
    items: [{
      type_salary_hour: new Types.ObjectId(line.type_salary_hour),
      hours: line.hours,
      amount: line.amount
    }],
    amount: line.amount,
    status,
    paidAt: new Date()
  })

const mockExistingReferences = () => {
  vi.spyOn(User, 'exists').mockResolvedValue({
    _id: new Types.ObjectId(valid.user)
  })
  vi.spyOn(TypeSalaryHour, 'exists').mockResolvedValue({
    _id: new Types.ObjectId(line.type_salary_hour)
  })
}

afterEach(() => vi.restoreAllMocks())

describe('payment validation and persistence', () => {
  it('returns a validation error as 400 instead of 500', async () => {
    mockExistingReferences()
    const error = new mongoose.Error.ValidationError()
    error.addError(
      'items.0.hours',
      new mongoose.Error.ValidatorError({
        message: 'La cantidad de horas no es válida'
      })
    )
    vi.spyOn(PaymentHistory, 'create').mockRejectedValue(error)
    const res = response()

    await savePayment(request({}, valid), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({
      message: 'La cantidad de horas no es válida'
    })
  })

  it.each([
    ...[
      { hours: 0 },
      { hours: -1 },
      { hours: '2' },
      { amount: -1 },
      { amount: null },
      { amount: Infinity },
      { type_salary_hour: 'invalid' }
    ].map((patch) => ({ items: [{ ...line, ...patch }] })),
    { items: [] },
    { items: [null] },
    { user: 'invalid' },
    { periodStart: '' },
    { periodEnd: '2026-11-30' },
    { periodStart: '2026-02-30' }
  ])('rejects invalid fields %j', async (patch) => {
    const create = vi.spyOn(PaymentHistory, 'create')
    const res = response()

    await savePayment(request({}, { ...valid, ...patch }), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects nonexistent references', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue(null)
    vi.spyOn(TypeSalaryHour, 'exists').mockResolvedValue({
      _id: new Types.ObjectId(line.type_salary_hour)
    })
    const res = response()

    await savePayment(request({}, valid), res)

    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('stores both hour types in one payment and calculates the total instead of trusting the client', async () => {
    mockExistingReferences()
    const create = vi.spyOn(PaymentHistory, 'create').mockResolvedValue([
      paymentDocument()
    ])
    const items = [
      line,
      {
        type_salary_hour: '507f1f77bcf86cd799439013',
        hours: 2,
        amount: 200
      }
    ]

    await savePayment(
      request({}, { ...valid, items, amount: 999 }),
      response()
    )

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        ...valid,
        items,
        amount: 325,
        status: 'pendiente'
      })
    )
    expect(create.mock.calls[0]?.[0].paidAt).toBeInstanceOf(Date)
    expect(TypeSalaryHour.exists).toHaveBeenCalledWith({
      _id: items[1].type_salary_hour
    })
  })

  it('rejects a missing type in a later item', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue({
      _id: new Types.ObjectId(valid.user)
    })
    vi.spyOn(TypeSalaryHour, 'exists')
      .mockResolvedValueOnce({ _id: new Types.ObjectId(line.type_salary_hour) })
      .mockResolvedValueOnce(null)
    const res = response()

    await savePayment(
      request(
        {},
        {
          ...valid,
          items: [
            line,
            { ...line, type_salary_hour: '507f1f77bcf86cd799439013' }
          ]
        }
      ),
      res
    )

    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('sums cents accurately and upgrades an old payment on edit', async () => {
    mockExistingReferences()
    const query = PaymentHistory.findByIdAndUpdate(valid.user, {}, {})
    vi.spyOn(query, 'exec').mockResolvedValue(paymentDocument())
    const update = vi
      .spyOn(PaymentHistory, 'findByIdAndUpdate')
      .mockReturnValue(query)
    const items = [
      { ...line, amount: 0.1 },
      { ...line, amount: 0.2 }
    ]

    await savePayment(
      request({ id: valid.user }, { ...valid, items }),
      response()
    )

    expect(update).toHaveBeenCalledWith(
      valid.user,
      {
        $set: expect.objectContaining({
          ...valid,
          items,
          amount: 0.3,
          paidAt: expect.any(Date)
        }),
        $unset: { type_salary_hour: '', hours: '' }
      },
      expect.anything()
    )
  })

  it('marks a payment as paid', async () => {
    const query = PaymentHistory.findByIdAndUpdate(valid.user, {}, {})
    vi.spyOn(query, 'exec').mockResolvedValue(paymentDocument('pagado'))
    const update = vi
      .spyOn(PaymentHistory, 'findByIdAndUpdate')
      .mockReturnValue(query)
    const res = response()

    await markPaymentPaid(request({ id: valid.user }), res)

    expect(update).toHaveBeenCalledWith(
      valid.user,
      { $set: { status: 'pagado' } },
      expect.anything()
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('rejects invalid payment IDs before deleting', async () => {
    const remove = vi.spyOn(PaymentHistory, 'findByIdAndDelete')
    const res = response()

    await deletePayment(request({ id: 'invalid' }), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(remove).not.toHaveBeenCalled()
  })

  it('returns 404 when the payment history does not exist', async () => {
    const query = PaymentHistory.findByIdAndDelete(valid.user)
    vi.spyOn(query, 'exec').mockResolvedValue(null)
    const remove = vi
      .spyOn(PaymentHistory, 'findByIdAndDelete')
      .mockReturnValue(query)
    const res = response()

    await deletePayment(request({ id: valid.user }), res)

    expect(remove).toHaveBeenCalledWith(valid.user)
    expect(res.status).toHaveBeenCalledWith(404)
    expect(res.json).toHaveBeenCalledWith({ message: 'Pago no encontrado' })
  })

  it('permanently removes a paid payment history', async () => {
    const query = PaymentHistory.findByIdAndDelete(valid.user)
    vi.spyOn(query, 'exec').mockResolvedValue(paymentDocument('pagado'))
    const remove = vi
      .spyOn(PaymentHistory, 'findByIdAndDelete')
      .mockReturnValue(query)
    const res = response()

    await deletePayment(request({ id: valid.user }), res)

    expect(remove).toHaveBeenCalledWith(valid.user)
    expect(res.status).toHaveBeenCalledWith(204)
    expect(res.end).toHaveBeenCalledOnce()
  })
})
