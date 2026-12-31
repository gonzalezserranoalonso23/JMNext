import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  useGetDailyInformation
} from '@/features/dailyInformation.features'
import DailyInformationDashboard from './DailyInformationDashboard'
import { getBeforeDay } from '@/helpers/date'
import { successfulQueryResult } from '@/test/queryResults'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformation: vi.fn()
}))

const getDailyInformationMock = vi.mocked(useGetDailyInformation)

describe('DailyInformationDashboard', () => {
  afterEach(() => cleanup())

  it('abre consultando la fecha actual', () => {
    getDailyInformationMock.mockReturnValue(successfulQueryResult({
      _id: 'latest',
      date: '2026-12-04',
      cashSales: 900,
      cardSales: 0,
      totalSales: 900,
      totalTransactions: 1
    }))

    render(<DailyInformationDashboard />)

    expect(getDailyInformationMock).toHaveBeenCalledWith(expect.any(String))
    expect(screen.getByLabelText('Fecha')).toHaveValue(getBeforeDay())
    expect(screen.getAllByText('$900.00')).toHaveLength(2)
    const heading = screen.getByRole('heading', { name: 'Ventas por día' })
    expect(heading.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('muestra un aviso cuando no hay registros', () => {
    getDailyInformationMock.mockReturnValue(successfulQueryResult(null))

    render(<DailyInformationDashboard />)

    expect(screen.getByText('No hay ventas anteriores para esta fecha.')).toBeTruthy()
  })
})
