import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReportsSalesAndMovements from './ReportsSalesAndMovements'
import { useGetDailyInformationPages } from '@/features/dailyInformation.features'
import { successfulInfiniteQueryResult } from '@/test/queryResults'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationPages: vi.fn()
}))

const getPagesMock = vi.mocked(useGetDailyInformationPages)

describe('ReportsSalesAndMovements', () => {
  afterEach(() => cleanup())

  it('muestra el reporte de ventas', () => {
    getPagesMock.mockReturnValue(successfulInfiniteQueryResult([{
      data: [],
      page: 1,
      limit: 20,
      total: 0,
      hasNextPage: false
    }]))

    render(<ReportsSalesAndMovements />)

    expect(screen.getByRole('heading', { name: 'Ventas' })).toBeInTheDocument()
  })
})
