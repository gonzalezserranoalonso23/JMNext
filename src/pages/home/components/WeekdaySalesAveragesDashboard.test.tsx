import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WeekdaySalesAveragesDashboard from './WeekdaySalesAveragesDashboard'
import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationDashboard: vi.fn()
}))

const getDashboardMock = vi.mocked(useGetDailyInformationDashboard)

describe('WeekdaySalesAveragesDashboard', () => {
  afterEach(() => cleanup())

  it('mantiene la card adaptable y cambia entre ventas y transacciones', () => {
    getDashboardMock.mockReturnValue({
      data: { weekday: [{ weekday: 1, salesAverage: 1000, transactionsAverage: 10, registeredDays: 1 }] },
      isLoading: false,
      isError: false
    } as ReturnType<typeof useGetDailyInformationDashboard>)

    render(<WeekdaySalesAveragesDashboard />)

    const card = screen.getByRole('region', {
      name: 'Promedio de ventas por día de la semana'
    })
    const select = screen.getByLabelText('Tipo de promedio')
    const chart = screen.getByRole('img', {
      name: 'Gráfica del promedio de ventas por día de la semana'
    })

    expect(card.className).toContain('min-w-0')
    expect(select.className).toContain('w-full')
    expect(select.className).toContain('min-w-0')
    expect(select).toHaveClass('h-11')
    expect(chart.closest('.w-full')).not.toBeNull()
    expect(chart).toHaveClass('ts-chart')

    fireEvent.change(select, { target: { value: 'transactions' } })

    expect(
      screen.getByRole('heading', {
        name: 'Promedio de transacciones por día de la semana'
      })
    ).toBeTruthy()
    expect(
      screen.getByRole('img', {
        name: 'Gráfica del promedio de transacciones por día de la semana'
      })
    ).toBeTruthy()
  })
})
