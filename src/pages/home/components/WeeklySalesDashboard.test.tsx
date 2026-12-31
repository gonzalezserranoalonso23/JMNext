import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WeeklySalesDashboard, { weeklySalesReducer } from './WeeklySalesDashboard'
import { useGetDailyInformationPages } from '@/features/dailyInformation.features'
import { successfulInfiniteQueryResult } from '@/test/queryResults'
import type { DailyInformationPage } from '@/types/dailyInformation'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationPages: vi.fn()
}))

vi.mock('@/utils/dateDisplay', () => ({
  mondayMexicoCity: () => '2026-11-23',
  sundayMexicoCity: () => '2026-11-29',
  formatDate: (value: unknown) => value
}))

const getWeeklyMock = vi.mocked(useGetDailyInformationPages)

describe('WeeklySalesDashboard', () => {
  afterEach(() => cleanup())

  it('acumula efectivo, tarjeta y transacciones con un reducer', () => {
    expect(
      [
        { cashSales: 100, cardSales: 200, totalTransactions: 2 },
        { cashSales: 50, cardSales: 25, totalTransactions: 1 }
      ].reduce(weeklySalesReducer, {
        cashSales: 0,
        cardSales: 0,
        totalTransactions: 0,
        registeredDays: 0
      })
    ).toEqual({
      cashSales: 150,
      cardSales: 225,
      totalTransactions: 3,
      registeredDays: 2
    })
  })

  it('consulta desde el lunes hasta el domingo y muestra promedios por día registrado', () => {
    const page: DailyInformationPage = {
      data: [
        { _id: '1', date: '2026-11-23', cashSales: 900, cardSales: 100, totalTransactions: 3 },
        { _id: '2', date: '2026-11-24', cashSales: 100, cardSales: 400, totalTransactions: 2 }
      ],
      page: 1,
      limit: 20,
      total: 2,
      hasNextPage: false
    }
    getWeeklyMock.mockReturnValue(successfulInfiniteQueryResult([page]))

    render(<WeeklySalesDashboard />)

    expect(getWeeklyMock).toHaveBeenCalledWith(
      '',
      true,
      '2026-11-23',
      '2026-11-29'
    )
    expect(
      screen.getByRole('heading', { name: 'Ventas de esta semana' })
    ).toBeTruthy()
    expect(screen.getByText('Promedios')).toBeTruthy()
    expect(screen.getByText('$1000.00')).toBeTruthy()
    expect(screen.getAllByText('$500.00')).toHaveLength(2)
    expect(screen.getByText('$250.00')).toBeTruthy()
    expect(screen.getByText('5')).toBeTruthy()
    expect(screen.getByText('2.50')).toBeTruthy()
  })
})
