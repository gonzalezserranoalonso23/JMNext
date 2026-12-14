import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReportsSalesAndMovements from './ReportsSalesAndMovements'
import { useGetDailyInformationPages } from '@/features/dailyInformation.features'

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformationPages: vi.fn()
}))

const getPagesMock = vi.mocked(useGetDailyInformationPages)

describe('ReportsSalesAndMovements', () => {
  afterEach(() => cleanup())

  it('enlaza el historial de cajas desde Reportes', () => {
    getPagesMock.mockReturnValue({
      data: { pages: [{ data: [], total: 0 }] },
      isLoading: false,
      isError: false
    } as any)

    render(<ReportsSalesAndMovements />)

    expect(
      screen.getByRole('link', { name: 'Historial de cajas' })
    ).toHaveAttribute('href', '/cash-history')
  })
})
