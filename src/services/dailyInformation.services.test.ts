import { beforeEach, expect, it, vi } from 'vitest'
import axios from '@/libs/axios'
import { getAllDailyInformations } from './dailyInformation.services'

vi.mock('@/libs/axios', () => ({ default: { get: vi.fn() } }))
const get = vi.mocked(axios.get)
beforeEach(() => { get.mockReset() })

const page = (ids: string[]) => ({
  data: { data: ids.map((_id) => ({ _id })), total: 3, limit: 2 }
})

it('only downloads pages that exist and keeps the filters', async () => {
  get.mockResolvedValueOnce(page(['a', 'b'])).mockResolvedValueOnce(page(['c']))
  const rows = await getAllDailyInformations({ from: '2026-01-01' })
  expect(rows.map((row) => row._id)).toEqual(['a', 'b', 'c'])
  expect(get).toHaveBeenCalledTimes(2)
  expect(get.mock.calls[1][1]?.params).toMatchObject({ page: 2, from: '2026-01-01' })
})

it('does not export duplicate or missing rows', async () => {
  get.mockResolvedValueOnce(page(['a', 'b'])).mockResolvedValueOnce(page(['b']))
  await expect(getAllDailyInformations()).rejects.toThrow('Las ventas cambiaron')
})
