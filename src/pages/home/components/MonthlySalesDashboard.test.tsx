import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MonthlySalesDashboard, { monthlySalesReducer } from './MonthlySalesDashboard'
import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { successfulQueryResult } from '@/test/queryResults'
import type { DailyInformationDashboardData } from '@/types/dailyInformation'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationDashboard: vi.fn()
}))

vi.mock('@/utils/dateDisplay', () => ({
  addCalendarDays: (value: unknown, offset: number) =>
    offset === -29
      ? '2026-11-02'
      : offset === -6
        ? '2026-11-25'
        : (() => {
            const date = new Date(`${value}T00:00:00Z`)
            date.setUTCDate(date.getUTCDate() + offset)
            return date.toISOString().slice(0, 10)
          })(),
  formatDate: (value: unknown) => value,
  isoDay: (value: unknown) => value,
  todayMexicoCity: () => '2026-12-01'
}))

const getDashboardMock = vi.mocked(useGetDailyInformationDashboard)
const renderDashboard = (queryClient = new QueryClient()) =>
  render(
    <QueryClientProvider client={queryClient}>
      <MonthlySalesDashboard />
    </QueryClientProvider>
  )
const dashboardData = (
  latest: DailyInformationDashboardData['latest'],
  recent: DailyInformationDashboardData['recent']
): DailyInformationDashboardData => ({
  latest,
  recent,
  monthly: [],
  weekday: [],
  historical: {
    cashSales: 0,
    cardSales: 0,
    totalTransactions: 0,
    registeredDays: 0
  }
})

describe('MonthlySalesDashboard', () => {
  afterEach(() => cleanup())

  it('invalida el dashboard cuando cambia el rango', () => {
    const queryClient = new QueryClient()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    getDashboardMock.mockReturnValue(successfulQueryResult(
      dashboardData({ _id: 'latest', date: '2026-12-01' }, [])
    ))

    renderDashboard(queryClient)
    fireEvent.change(screen.getByLabelText('Rango de ventas'), { target: { value: '30' } })

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['DailyInformation', 'dashboard']
    })
  })

  it('acumula las ventas del mes seleccionado', () => {
    expect(
      [
        {
          _id: '1',
          date: '2026-12-01',
          totalSales: 300,
          cashSales: 100,
          cardSales: 200,
          totalTransactions: 3
        },
        {
          _id: '2',
          date: '2026-12-02',
          totalSales: 150,
          cashSales: 50,
          cardSales: 100,
          totalTransactions: 2
        }
      ].reduce(monthlySalesReducer, {
        totalSales: 0,
        cashSales: 0,
        cardSales: 0,
        totalTransactions: 0
      })
    ).toEqual({
      totalSales: 450,
      cashSales: 150,
      cardSales: 300,
      totalTransactions: 5
    })
  })

  it('consulta los últimos 7 días por defecto', () => {
    getDashboardMock.mockReturnValue(successfulQueryResult(
      dashboardData(
        { _id: 'latest', date: '2026-12-01' },
        [{
          _id: 'record-1',
          date: '2026-12-01',
          totalSales: 1000,
          cashSales: 600,
          cardSales: 400,
          totalTransactions: 5
        }]
      )
    ))

    renderDashboard()

    expect(
      screen.getByRole('heading', { name: 'Ventas de los últimos 7 días' })
    ).toBeTruthy()
    expect(screen.getAllByText('$1000.00')).toHaveLength(2)
    expect(screen.getByText('$600.00')).toBeTruthy()
    expect(screen.getByText('$400.00')).toBeTruthy()
    expect(screen.getByText('5')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Rango de ventas'), {
      target: { value: '30' }
    })

  })
})
