import { afterEach, describe, expect, it, vi } from 'vitest'
import PaymentHistory from '../models/paymentHistory.model'
import { getVisiblePayment, paymentDay } from './paymentVisibility.service'

afterEach(() => vi.restoreAllMocks())

describe('payment release by local calendar day', () => {
  it('uses Mexican midnight rather than UTC midnight', () => {
    expect(paymentDay(new Date('2026-12-04T05:59:59Z'))).toBe('2026-12-03')
    expect(paymentDay(new Date('2026-12-04T06:00:00Z'))).toBe('2026-12-04')
  })

  it('scopes the database query to the user, excludes future days, and sums only the latest released day', async () => {
    const aggregate = vi.spyOn(PaymentHistory, 'aggregate').mockResolvedValue([{ date: '2026-12-03', amount: 325 }])
    const id = '507f1f77bcf86cd799439011'
    expect(await getVisiblePayment(id, new Date('2026-12-03T18:00:00Z'))).toEqual({ date: '2026-12-03', amount: 325, isToday: true })
    const pipeline = aggregate.mock.calls[0][0]
    expect(pipeline[0]).toMatchObject({ $match: { status: 'pagado' } })
    expect(JSON.stringify(pipeline[0])).toContain(id)
    expect(pipeline[1]).toMatchObject({
      $set: {
        paymentDay: {
          $dateToString: { timezone: 'America/Mexico_City' }
        }
      }
    })
    expect(pipeline[2]).toEqual({ $match: { paymentDay: { $ne: null, $lte: '2026-12-03' } } })
    expect(pipeline[3]).toEqual({ $group: { _id: '$paymentDay', amount: { $sum: '$amount' } } })
    expect(pipeline[4]).toEqual({ $sort: { _id: -1 } })
    expect(pipeline[5]).toEqual({ $limit: 1 })
  })

  it('does not return an amount when no payment has reached its payment day', async () => {
    vi.spyOn(PaymentHistory, 'aggregate').mockResolvedValue([])
    expect(await getVisiblePayment('507f1f77bcf86cd799439011')).toBeNull()
  })

  it('marks previous released payments as historical', async () => {
    vi.spyOn(PaymentHistory, 'aggregate').mockResolvedValue([{ date: '2026-12-01', amount: 100 }])
    expect(await getVisiblePayment('507f1f77bcf86cd799439011', new Date('2026-12-03T18:00:00Z'))).toMatchObject({ isToday: false })
  })
})
