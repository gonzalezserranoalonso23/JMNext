import { afterEach, expect, it, vi } from 'vitest'
import CashVault from '../models/cashVault.model'
import DailyInformation from '../models/dailyInformation.model'
import { todayMexicoCity } from '../../utils/dateDisplay'
import { updateCashVault } from './cashVault.controller'
import { createDailyInformation } from './dailyInformation.controller'
import dashboard from './dailyInformationDashboard.controller'
import type { ApiResponse, NativeRequest, RequestBody } from '../types'

afterEach(() => vi.restoreAllMocks())

const request = (body: RequestBody): NativeRequest => ({
  headers: {}, params: {}, user: { id: 'admin', sv: 'test' },
  userId: 'admin', isAdmin: true, query: {}, body
})
const response = () => ({
  status: vi.fn().mockReturnThis(), json: vi.fn(), end: vi.fn(),
  setHeader: vi.fn(), redirect: vi.fn(), headersSent: false
} satisfies ApiResponse)

it('rejects an outdated vault version without upserting a replacement', async () => {
  const date = todayMexicoCity()
  const expectedUpdatedAt = '2026-01-01T12:00:00.000Z'
  const write = vi.spyOn(CashVault, 'findOneAndUpdate').mockReturnValue({
    populate: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(null)
  } as never)
  const res = response()
  await updateCashVault(request({ date, expectedUpdatedAt, denominations: { 50: 2 } }), res)
  expect(write).toHaveBeenCalledWith(
    { date, updatedAt: new Date(expectedUpdatedAt) },
    { $set: expect.objectContaining({ total: 100 }) },
    expect.objectContaining({ upsert: false })
  )
  expect(res.status).toHaveBeenCalledWith(409)
})

it.each([{}, { 50: -1 }, { 50: 0.5 }, { 50: 'Infinity' }, { 33: 1 }])(
  'rejects an invalid cash count %j', async (denominations) => {
    const write = vi.spyOn(CashVault, 'findOneAndUpdate')
    const res = response()
    await updateCashVault(request({ date: todayMexicoCity(), expectedUpdatedAt: null, denominations }), res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(write).not.toHaveBeenCalled()
  }
)

it('rejects calendar rollovers before saving sales', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const save = vi.spyOn(DailyInformation, 'create')
  const res = response()
  await createDailyInformation(request({
    date: '2026-02-29', cashSales: 100, cardSales: 0, totalTransactions: 1
  }), res)
  expect(res.status).toHaveBeenCalledWith(400)
  expect(save).not.toHaveBeenCalled()
})

it('keeps historical totals while limiting recent sales and normalizing legacy dates', async () => {
  const rows = [
    { date: 'invalid', totalSales: 999 },
    { date: '31/12/2026', totalSales: 20 },
    { date: '2027-01-01', totalSales: 30 },
    { date: '2025-01-01', totalSales: 10 }
  ]
  vi.spyOn(DailyInformation, 'find').mockReturnValue({
    select: vi.fn().mockReturnThis(), sort: vi.fn().mockReturnThis(),
    lean: vi.fn().mockReturnThis(), cursor: () => rows
  } as never)
  const res = response()
  await dashboard(request({}), res)
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
    latest: rows[2],
    recent: [{ date: '2026-12-31', totalSales: 20 }, rows[2]],
    historical: expect.objectContaining({ registeredDays: 3 }),
    monthly: [
      { month: '2025-01', totalSales: 10 },
      { month: '2026-12', totalSales: 20 },
      { month: '2027-01', totalSales: 30 }
    ]
  }))
})
