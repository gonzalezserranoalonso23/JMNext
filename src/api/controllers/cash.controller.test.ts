import { afterEach, describe, expect, it, vi } from 'vitest'
import CashRegister from '../models/cashRegister.model'
import {
  deleteLatestCashRegister,
  getCashHistory
} from './cash.controller'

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

  describe('deleteLatestCashRegister', () => {
    it('deletes only the latest closed register with explicit confirmation', async () => {
      const id = '507f1f77bcf86cd799439011'
      const latestQuery = {
        sort: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue({ _id: id })
      }
      const deleteQuery = {
        lean: vi.fn().mockResolvedValue({ _id: id })
      }
      vi.spyOn(CashRegister, 'findOne').mockReturnValue(latestQuery as any)
      const remove = vi
        .spyOn(CashRegister, 'findOneAndDelete')
        .mockReturnValue(deleteQuery as any)
      const res = response()

      await deleteLatestCashRegister({ body: { id, confirm: true } }, res)

      expect(CashRegister.findOne).toHaveBeenCalledWith({ status: 'closed' })
      expect(remove).toHaveBeenCalledWith({ _id: id, status: 'closed' })
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({ deletedId: id })
    })

    it('rejects a stale ID and leaves the latest register untouched', async () => {
      const latestQuery = {
        sort: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue({
          _id: '507f1f77bcf86cd799439012'
        })
      }
      vi.spyOn(CashRegister, 'findOne').mockReturnValue(latestQuery as any)
      const remove = vi.spyOn(CashRegister, 'findOneAndDelete')
      const res = response()

      await deleteLatestCashRegister(
        { body: { id: '507f1f77bcf86cd799439011', confirm: true } },
        res
      )

      expect(res.status).toHaveBeenCalledWith(409)
      expect(remove).not.toHaveBeenCalled()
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
