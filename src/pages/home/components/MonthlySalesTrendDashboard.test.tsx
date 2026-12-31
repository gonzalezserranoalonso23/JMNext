import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MonthlySalesTrendDashboard, { monthlySalesTrend } from './MonthlySalesTrendDashboard'
import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'
import { successfulQueryResult } from '@/test/queryResults'
import type { DailyInformationDashboardData } from '@/types/dailyInformation'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationDashboard: vi.fn()
}))

const getDashboardMock = vi.mocked(useGetDailyInformationDashboard)

describe('monthlySalesTrend', () => {
  it('calcula crecimiento contra el promedio de los dos meses anteriores', () => {
    const trend = monthlySalesTrend([
        { date: '2026-10-01', totalSales: 250 },
        { date: '2026-10-02', totalSales: 250 },
        { date: '2026-11-01', totalSales: 500 },
        { date: '2026-11-02', totalSales: 500 },
        { date: '2026-12-01', totalSales: 1500 },
        { date: '2026-12-02', totalSales: 500 }
      ])
    expect(trend).toMatchObject({
      currentMonth: '2026-12',
      priorMonth: '2026-11',
      twoMonthsAgo: '2026-10',
      currentTotal: 2000,
      priorTotal: 1000,
      twoMonthsAgoTotal: 500,
      comparisonTotal: 750,
      percentage: expect.closeTo(166.66666666666666, 12)
    })
  })
})

describe('MonthlySalesTrendDashboard', () => {
  afterEach(() => cleanup())

  it('muestra crecimiento y los totales de ambos meses', () => {
    const recent: DailyInformationDashboardData['recent'] = [
      { _id: '1', date: '2026-10-01', totalSales: 250 },
      { _id: '2', date: '2026-10-02', totalSales: 250 },
      { _id: '3', date: '2026-11-01', totalSales: 500 },
      { _id: '4', date: '2026-11-02', totalSales: 500 },
      { _id: '5', date: '2026-12-01', totalSales: 2000 },
      { _id: '6', date: '2026-12-02', totalSales: 0 }
    ]
    getDashboardMock.mockReturnValue(successfulQueryResult({
      recent,
      monthly: [],
      weekday: [],
      historical: {
        cashSales: 0,
        cardSales: 0,
        totalTransactions: 0,
        registeredDays: 0
      },
      latest: { _id: '6', date: '2026-12-02' }
    }))

    render(<MonthlySalesTrendDashboard />)

    expect(screen.getByRole('heading', { name: 'Tendencia mensual' })).toBeTruthy()
    expect(screen.getByText('Crecimiento')).toBeTruthy()
    expect(screen.getByText('+166.67%')).toBeTruthy()
    expect(screen.getByText('$2000.00')).toBeTruthy()
    expect(screen.getByText('$750.00')).toBeTruthy()
  })
})
