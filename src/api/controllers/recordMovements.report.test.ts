import { afterEach, expect, it, vi } from 'vitest'
import RecordMovement from '../models/recordMovement.model'
import type { ApiResponse, NativeRequest } from '../types'
import { getRecordMovements } from './recordMovements.controller'

afterEach(() => vi.restoreAllMocks())

it('aggregates the entire date range once and pages the matching records', async () => {
  const createdAt = new Date('2026-12-01T12:00:00Z')
  const rows = Array.from({ length: 21 }, (_, index) => ({
    amount: index + 1, createdAt, _id: (100 - index).toString(16).padStart(24, '0')
  }))
  const cursor = {
    sort: vi.fn().mockReturnThis(), populate: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(rows)
  }
  const find = vi.spyOn(RecordMovement, 'find').mockReturnValue(cursor as never)
  const totals = { entries: 10000, exits: 2500 }
  const aggregate = vi.spyOn(RecordMovement, 'aggregate').mockResolvedValue([totals])
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as ApiResponse
  const query = { report: '1', cursor: '', limit: '20', from: '2026-01-01', to: '2026-12-31' }
  const req: NativeRequest = {
    method: 'GET', url: '/api/record-movements', headers: {}, body: {}, params: {},
    user: { id: 'admin', sv: 'test' }, userId: 'admin', query, isAdmin: true
  }
  await getRecordMovements(req, res)
  const filter = { date: { $gte: query.from, $lte: query.to } }
  expect(find).toHaveBeenCalledWith(filter)
  expect(aggregate).toHaveBeenCalledWith([{ $match: filter }, { $group: expect.any(Object) }])
  query.cursor = `${createdAt.getTime()}:${rows[19]._id}`
  expect(res.json).toHaveBeenCalledWith({ data: rows.slice(0, 20), nextCursor: query.cursor, totals })
  cursor.lean.mockResolvedValueOnce([rows[20]])
  await getRecordMovements(req, res)
  expect(find).toHaveBeenLastCalledWith({
    ...filter,
    $or: [{ createdAt: { $lt: createdAt } }, { createdAt: null }, { createdAt, _id: { $lt: rows[19]._id } }]
  })
  expect(res.json).toHaveBeenLastCalledWith({ data: [rows[20]], nextCursor: null })
  expect(cursor.skip).not.toHaveBeenCalled()
  expect(cursor.limit).toHaveBeenLastCalledWith(21)
  expect(aggregate).toHaveBeenCalledTimes(1)
})
