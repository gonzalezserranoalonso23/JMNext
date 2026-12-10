import { afterEach, describe, expect, it, vi } from 'vitest'
import CashRegister from '../models/cashRegister.model'
import { getCashHistory } from './cash.controller'

const response = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn()
})

afterEach(() => vi.restoreAllMocks())

describe('cash history pagination', () => {
  it('returns a requested page with its total and movement totals', async () => {
    const records = [
      {
        _id: 'register-21',
        movements: [
          { type: 'in', amount: 20 },
          { type: 'out', amount: 5 }
        ]
      }
    ]
    const query = {
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(records)
    }
    vi.spyOn(CashRegister, 'find').mockReturnValue(query as any)
    vi.spyOn(CashRegister, 'countDocuments').mockResolvedValue(41 as any)
    const res = response()

    await getCashHistory(
      {
        query: {
          from: '2026-01-01',
          to: '2026-12-31',
          page: '2',
          limit: '20'
        }
      },
      res
    )

    expect(CashRegister.find).toHaveBeenCalledWith({
      status: 'closed',
      date: { $gte: '2026-01-01', $lte: '2026-12-31' }
    })
    expect(query.skip).toHaveBeenCalledWith(20)
    expect(query.limit).toHaveBeenCalledWith(20)
    expect(CashRegister.countDocuments).toHaveBeenCalledWith({
      status: 'closed',
      date: { $gte: '2026-01-01', $lte: '2026-12-31' }
    })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      data: [{ ...records[0], cashIn: 20, cashOut: 5 }],
      page: 2,
      limit: 20,
      total: 41,
      totalPages: 3,
      hasNextPage: true
    })
  })

  it('rejects invalid pagination before querying the database', async () => {
    const find = vi.spyOn(CashRegister, 'find')
    const res = response()

    await getCashHistory({ query: { page: '0' } }, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(find).not.toHaveBeenCalled()
  })
})
