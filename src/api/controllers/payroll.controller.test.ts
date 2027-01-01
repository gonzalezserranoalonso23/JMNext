import { afterEach, describe, expect, it, vi } from 'vitest'
import mongoose, { Types } from 'mongoose'
import { deletePayment, getMyPayments, getPayments, markPaymentPaid, savePayment } from './payroll.controller'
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

describe('personal payment history', () => {
  it('denies users without salary before querying payments', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue(null)
    const find = vi.spyOn(PaymentHistory, 'find')
    const res = response()
    await getMyPayments(request({}), res)
    expect(res.status).toHaveBeenCalledWith(403)
    expect(find).not.toHaveBeenCalled()
  })

  it('uses the session owner even if a different user is requested', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue({ _id: new Types.ObjectId(valid.user) })
    const query = {
      select: vi.fn().mockReturnThis(), sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(Array(6).fill({ amount: 125 }))
    }
    const find = vi.spyOn(PaymentHistory, 'find').mockReturnValue(query as never)
    const res = response()
    await getMyPayments({ ...request({}), isAdmin: false, query: { user: 'other', page: '2' } }, res)
    expect(find).toHaveBeenCalledWith({
      user: valid.user,
      $expr: { $lte: [
        { $dateToString: {
          date: { $ifNull: ['$paidAt', '$registeredAt'] },
          format: '%Y-%m-%d', timezone: 'America/Mexico_City', onNull: '9999-12-31'
        } },
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
      ] }
    })
    expect(query.skip).toHaveBeenCalledWith(5)
    expect(res.json).toHaveBeenCalledWith({ data: Array(5).fill({ amount: 125 }), hasNextPage: true })
  })
})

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
    expect(create.mock.calls[0]?.[0].registeredAt).toBeInstanceOf(Date)
    expect(create.mock.calls[0]?.[0].paidAt).toBeUndefined()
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
        $set: { ...valid, items, amount: 0.3 },
        $unset: { type_salary_hour: '', hours: '' }
      },
      expect.anything()
    )
  })

  it('reads paid and legacy payments without changing their stored state', async () => {
    const rows = {
      sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(), populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([{ status: 'pagado' }, { amount: 15 }])
    }
    vi.spyOn(PaymentHistory, 'find').mockReturnValue(rows as never)
    vi.spyOn(PaymentHistory, 'countDocuments').mockResolvedValue(2)
    const write = vi.spyOn(PaymentHistory, 'updateMany')
    const res = response()
    await getPayments(request({}), res)
    expect(write).not.toHaveBeenCalled()
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      data: [{ status: 'pagado' }, { amount: 15, status: 'pendiente' }]
    }))
  })

  it('returns the original confirmation on retry', async () => {
    const update = PaymentHistory.findOneAndUpdate({ _id: valid.user }, {})
    vi.spyOn(update, 'exec').mockResolvedValue(null)
    vi.spyOn(PaymentHistory, 'findOneAndUpdate').mockReturnValue(update)
    const original = paymentDocument('pagado')
    original.paidAt = new Date('2026-12-01T12:00:00Z')
    const lookup = PaymentHistory.findById(valid.user)
    vi.spyOn(lookup, 'exec').mockResolvedValue(original)
    vi.spyOn(PaymentHistory, 'findById').mockReturnValue(lookup)
    const res = response()
    await markPaymentPaid(request({ id: valid.user }), res)
    expect(res.json).toHaveBeenCalledWith(original)
  })

  it('marks a payment as paid', async () => {
    const query = PaymentHistory.findOneAndUpdate({ _id: valid.user }, {}, {})
    vi.spyOn(query, 'exec').mockResolvedValue(paymentDocument('pagado'))
    const update = vi
      .spyOn(PaymentHistory, 'findOneAndUpdate')
      .mockReturnValue(query)
    const res = response()

    await markPaymentPaid(request({ id: valid.user }), res)

    expect(update).toHaveBeenCalledWith(
      { _id: valid.user, status: { $ne: 'pagado' } },
      { $set: { status: 'pagado', paidAt: expect.any(Date) } },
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
