import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  useGetDailyInformation
} from '@/features/dailyInformation.features'
import DailyInformationDashboard from './DailyInformationDashboard'
import { getBeforeDay } from '@/helpers/date'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformation: vi.fn()
}))

const getDailyInformationMock = vi.mocked(useGetDailyInformation)

describe('DailyInformationDashboard', () => {
  afterEach(() => cleanup())

  it('abre consultando la fecha actual', () => {
    getDailyInformationMock.mockReturnValue({
      data: { _id: 'latest', date: '2026-12-04', cashSales: 900, cardSales: 0,
        totalSales: 900, totalTransactions: 1 },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn()
    } as any)

    render(<DailyInformationDashboard />)

    expect(getDailyInformationMock).toHaveBeenCalledWith(expect.any(String))
    expect(screen.getByLabelText('Fecha')).toHaveValue(getBeforeDay())
    expect(screen.getAllByText('$900.00')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Ventas por día' })).toBeTruthy()
  })

  it('muestra un aviso cuando no hay registros', () => {
    getDailyInformationMock.mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn()
    } as any)

    render(<DailyInformationDashboard />)

    expect(screen.getByText('No hay ventas anteriores para esta fecha.')).toBeTruthy()
  })
})
