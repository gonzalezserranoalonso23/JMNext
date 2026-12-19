import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  useGetDailyInformationDashboard,
  useGetDailyInformation
} from '@/features/dailyInformation.features'
import DailyInformationDashboard from './DailyInformationDashboard'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationDashboard: vi.fn(),
  useGetDailyInformation: vi.fn()
}))

const getDashboardMock = vi.mocked(useGetDailyInformationDashboard)
const getDailyInformationMock = vi.mocked(useGetDailyInformation)

const dashboard = (latest) => ({
  data: { latest, recent: [], monthly: [], weekday: [], historical: { registeredDays: latest ? 1 : 0 } },
  isLoading: false,
  isError: false
})

describe('DailyInformationDashboard', () => {
  afterEach(() => cleanup())

  it('abre con el registro más reciente', () => {
    getDashboardMock.mockReturnValue(dashboard({
      _id: 'latest', date: '2026-12-04', cashSales: 900, cardSales: 0,
      totalSales: 900, totalTransactions: 1
    }) as any)
    getDailyInformationMock.mockReturnValue(undefined as any)

    render(<DailyInformationDashboard />)

    expect(getDailyInformationMock).toHaveBeenCalledWith('')
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-12-04')
    expect(screen.getAllByText('$900.00')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Ventas por día' })).toBeTruthy()
  })

  it('muestra un aviso cuando no hay registros', () => {
    getDashboardMock.mockReturnValue(dashboard(null) as any)
    getDailyInformationMock.mockReturnValue(undefined as any)

    render(<DailyInformationDashboard />)

    expect(screen.getByText('No hay ventas anteriores para esta fecha.')).toBeTruthy()
  })
})
