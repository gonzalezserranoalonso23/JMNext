import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  useGetAllDailyInformations,
  useGetDailyInformation
} from '@/features/dailyInformation.features'
import DailyInformationDashboard from './DailyInformationDashboard'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetAllDailyInformations: vi.fn(),
  useGetDailyInformation: vi.fn()
}))

vi.mock('@/utils/dateDisplay', () => ({
  isoDay: (value) => value,
  latestSalesDate: () => '2026-12-04',
  todayMexicoCity: () => '2026-12-04',
  yesterdayMexicoCity: () => '2026-12-03'
}))

const getAllDailyInformationsMock = vi.mocked(useGetAllDailyInformations)
const getDailyInformationMock = vi.mocked(useGetDailyInformation)

describe('DailyInformationDashboard', () => {
  afterEach(() => {
    cleanup()
  })

  it('abre con el registro de la fecha más reciente y no bloquea el calendario', () => {
    getAllDailyInformationsMock.mockReturnValue({
      data: [
        {
          _id: 'latest',
          date: '2026-12-04',
          cashSales: 900,
          cardSales: 0,
          totalSales: 900,
          totalTransactions: 1
        },
        {
          _id: 'older',
          date: '2026-12-03',
          cashSales: 100,
          cardSales: 0,
          totalSales: 100,
          totalTransactions: 1
        }
      ],
      isLoading: false,
      isError: false
    } as any)
    getDailyInformationMock.mockReturnValue({
      data: {
        date: '2026-12-04',
        cashSales: 900,
        cardSales: 0,
        totalSales: 900,
        totalTransactions: 1
      },
      isLoading: false,
      isError: false
    } as any)

    render(<DailyInformationDashboard />)

    expect(getDailyInformationMock).toHaveBeenCalledWith('2026-12-04')
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-12-04')
    expect(screen.getByLabelText('Fecha')).not.toHaveAttribute('min')
    expect(screen.getByLabelText('Fecha')).not.toHaveAttribute('max')
    expect(screen.getAllByText('$900.00')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Ventas por día' })).toBeTruthy()
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['Ventas totales', 'Efectivo', 'Tarjeta', 'Transacciones']
    )
  })

  it('muestra un aviso cuando no hay registros', () => {
    getAllDailyInformationsMock.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false
    } as any)
    getDailyInformationMock.mockReturnValue({
      data: null,
      isLoading: false,
      isError: false
    } as any)

    render(<DailyInformationDashboard />)

    expect(
      screen.getByText('No hay ventas anteriores para esta fecha.')
    ).toBeTruthy()
  })

  it('muestra un registro único por fecha', () => {
    getAllDailyInformationsMock.mockReturnValue({
      data: [
        {
          _id: 'latest',
          date: '2026-12-04',
          cashSales: 300,
          cardSales: 0,
          totalSales: 300,
          totalTransactions: 1
        },
        {
          _id: 'same-date-older',
          date: '2026-12-04',
          cashSales: 100,
          cardSales: 0,
          totalSales: 100,
          totalTransactions: 1
        }
      ],
      isLoading: false,
      isError: false
    } as any)
    getDailyInformationMock.mockReturnValue({
      data: {
        date: '2026-12-04',
        cashSales: 300,
        cardSales: 0,
        totalSales: 300,
        totalTransactions: 1
      },
      isLoading: false,
      isError: false
    } as any)

    render(<DailyInformationDashboard />)

    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-12-04')
    expect(screen.getAllByText('$300.00')).toHaveLength(2)
  })
})
