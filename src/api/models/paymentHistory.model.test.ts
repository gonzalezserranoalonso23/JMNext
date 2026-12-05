import mongoose from 'mongoose'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  if (mongoose.models.PaymentHistory) mongoose.deleteModel('PaymentHistory')
})

describe('payment model reload', () => {
  it('replaces the cached single-hour schema and validates multiple hour types', async () => {
    vi.resetModules()
    if (mongoose.models.PaymentHistory) mongoose.deleteModel('PaymentHistory')
    const oldModel = mongoose.model('PaymentHistory', new mongoose.Schema({
      type_salary_hour: { type: mongoose.Schema.Types.ObjectId, required: [true, 'El tipo de hora es requerido'] },
      hours: { type: Number, required: true }
    }))
    const body = {
      user: new mongoose.Types.ObjectId(),
      periodStart: '2026-12-01', periodEnd: '2026-12-03',
      items: [
        { type_salary_hour: new mongoose.Types.ObjectId(), hours: 8, amount: 400 },
        { type_salary_hour: new mongoose.Types.ObjectId(), hours: 2, amount: 200 }
      ],
      amount: 600,
      status: 'pagado'
    }
    await expect(new oldModel(body).validate()).rejects.toMatchObject({
      errors: { type_salary_hour: { message: 'El tipo de hora es requerido' } }
    })
    const { default: PaymentHistory } = await import('./paymentHistory.model')
    expect(PaymentHistory).not.toBe(oldModel)
    const payment = new PaymentHistory(body)
    await expect(payment.validate()).resolves.toBeUndefined()
    expect(payment.items).toHaveLength(2)
    expect(payment.amount).toBe(600)
    expect(payment.status).toBe('pagado')
    expect(payment.type_salary_hour).toBeUndefined()
    expect(PaymentHistory.collection.name).toBe(oldModel.collection.name)

    vi.resetModules()
    const { default: reloaded } = await import('./paymentHistory.model')
    expect(reloaded).toBe(PaymentHistory)
  })
})
