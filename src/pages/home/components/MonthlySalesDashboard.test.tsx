import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MonthlySalesDashboard, { monthlySalesReducer } from './MonthlySalesDashboard'
import {
  useGetDailyInformationChart,
  useGetDailyInformationPages
} from '@/features/dailyInformation.features'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationChart: vi.fn(),
  useGetDailyInformationPages: vi.fn()
}))

vi.mock('@/utils/dateDisplay', () => ({
  addCalendarDays: (value, offset) =>
    offset === -29
      ? '2026-11-02'
      : offset === -6
        ? '2026-11-25'
        : value,
  isoDay: (value) => value,
  todayMexicoCity: () => '2026-12-01'
}))

const getMonthlyMock = vi.mocked(useGetDailyInformationPages)
const getChartMock = vi.mocked(useGetDailyInformationChart)

describe('MonthlySalesDashboard', () => {
  afterEach(() => cleanup())

  it('acumula las ventas del mes seleccionado', () => {
    expect(
      [
        {
          totalSales: 300,
          cashSales: 100,
          cardSales: 200,
          totalTransactions: 3
        },
        {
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
    getMonthlyMock.mockReturnValue({
      data: {
        pages: [
          {
            data: [
              {
                date: '2026-12-01',
                totalSales: 1000,
                cashSales: 600,
                cardSales: 400,
                totalTransactions: 5
              }
            ]
          }
        ]
      },
      isLoading: false,
      isError: false
    } as any)
    getChartMock.mockReturnValue({
      data: [
        {
          date: '2026-12-01',
          totalSales: 1000,
          cashSales: 600,
          cardSales: 400,
          totalTransactions: 5
        }
      ],
      isLoading: false,
      isError: false
    } as any)

    render(<MonthlySalesDashboard />)

    expect(
      screen.getByRole('heading', { name: 'Ventas de los últimos 7 días' })
    ).toBeTruthy()
    expect(getChartMock).toHaveBeenLastCalledWith(
      '2026-11-25',
      '2026-12-01',
      true
    )
    expect(screen.getByText('$1000.00')).toBeTruthy()
    expect(screen.getByText('$600.00')).toBeTruthy()
    expect(screen.getByText('$400.00')).toBeTruthy()
    expect(screen.getByText('5')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Rango de ventas'), {
      target: { value: '30' }
    })

    expect(getChartMock).toHaveBeenLastCalledWith(
      '2026-11-02',
      '2026-12-01',
      true
    )
  })
})
