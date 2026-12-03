import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HistoricalAveragesDashboard from './HistoricalAveragesDashboard'
import { useGetAllDailyInformations } from '@/features/dailyInformation.features'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetAllDailyInformations: vi.fn()
}))

vi.mock('@/utils/dateDisplay', () => ({
  formatDate: (value) => value,
  isoDay: (value) => value
}))

const getAllMock = vi.mocked(useGetAllDailyInformations)

describe('HistoricalAveragesDashboard', () => {
  afterEach(() => cleanup())

  it('muestra promedios históricos y la fecha del primer registro', () => {
    getAllMock.mockReturnValue({
      data: [
        {
          date: '2026-10-01',
          cashSales: 100,
          cardSales: 200,
          totalTransactions: 2
        },
        {
          date: '2026-10-02',
          cashSales: 300,
          cardSales: 400,
          totalTransactions: 4
        }
      ],
      isLoading: false,
      isError: false
    } as any)

    render(<HistoricalAveragesDashboard />)

    expect(
      screen.getByRole('heading', { name: 'Promedios históricos' })
    ).toBeTruthy()
    expect(screen.getByText('Registros desde 2026-10-01')).toBeTruthy()
    expect(screen.getByText('$200.00')).toBeTruthy()
    expect(screen.getByText('$300.00')).toBeTruthy()
    expect(screen.getByText('3.00')).toBeTruthy()
  })
})
