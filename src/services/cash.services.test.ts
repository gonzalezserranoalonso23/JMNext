import { afterEach, describe, expect, it, vi } from 'vitest'
import axios from '@/libs/axios'
import { getAllCashHistory } from './cash.services'

vi.mock('@/libs/axios', () => ({ default: { get: vi.fn() } }))

afterEach(() => vi.clearAllMocks())

describe('getAllCashHistory', () => {
  it('collects every filtered page for export', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({
      _id: `register-${index}`
    }))
    const lastPage = [{ _id: 'register-100' }]
    vi.mocked(axios.get)
      .mockResolvedValueOnce({
        data: { data: firstPage, hasNextPage: true }
      } as any)
      .mockResolvedValueOnce({
        data: { data: lastPage, hasNextPage: false }
      } as any)

    const result = await getAllCashHistory({
      from: '2026-01-01',
      to: '2026-12-31'
    })

    expect(result).toHaveLength(101)
    expect(axios.get).toHaveBeenNthCalledWith(1, '/api/cash/history', {
      params: {
        from: '2026-01-01',
        to: '2026-12-31',
        page: 1,
        limit: 100
      },
      signal: undefined
    })
    expect(axios.get).toHaveBeenNthCalledWith(2, '/api/cash/history', {
      params: {
        from: '2026-01-01',
        to: '2026-12-31',
        page: 2,
        limit: 100
      },
      signal: undefined
    })
  })
})
