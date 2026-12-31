import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HistoricalAveragesDashboard from './HistoricalAveragesDashboard'
import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationDashboard: vi.fn()
}))

vi.mock('@/utils/dateDisplay', () => ({
  formatDate: (value: unknown) => value,
  isoDay: (value: unknown) => value
}))

const getDashboardMock = vi.mocked(useGetDailyInformationDashboard)

describe('HistoricalAveragesDashboard', () => {
  afterEach(() => cleanup())

  it('muestra promedios históricos y la fecha del primer registro', () => {
    getDashboardMock.mockReturnValue({
      data: { historical: { cashSales: 200, cardSales: 300, totalTransactions: 3, registeredDays: 2 } },
      isLoading: false,
      isError: false
    } as ReturnType<typeof useGetDailyInformationDashboard>)

    render(<HistoricalAveragesDashboard />)

    expect(
      screen.getByRole('heading', { name: 'Promedios históricos' })
    ).toBeTruthy()
    expect(screen.getByText('2 días registrados')).toBeTruthy()
    expect(screen.getByText('$200.00')).toBeTruthy()
    expect(screen.getByText('$300.00')).toBeTruthy()
    expect(screen.getByText('3.00')).toBeTruthy()
  })
})
