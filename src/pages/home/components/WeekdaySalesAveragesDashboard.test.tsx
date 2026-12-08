import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WeekdaySalesAveragesDashboard from './WeekdaySalesAveragesDashboard'
import { useGetAllDailyInformations } from '@/features/dailyInformation.features'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetAllDailyInformations: vi.fn()
}))

const getAllMock = vi.mocked(useGetAllDailyInformations)

describe('WeekdaySalesAveragesDashboard', () => {
  afterEach(() => cleanup())

  it('mantiene la card adaptable y cambia entre ventas y transacciones', () => {
    getAllMock.mockReturnValue({
      data: [
        {
          date: '2026-12-07',
          totalSales: 1000,
          totalTransactions: 10
        }
      ],
      isLoading: false,
      isError: false
    } as any)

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
    expect(select).toHaveStyle({ height: '28px', minHeight: '28px' })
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
