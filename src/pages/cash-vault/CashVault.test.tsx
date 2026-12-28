import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCashVault, useUpdateCashVault } from '@/features/cashVault.features'
import CashVault from './CashVault'

vi.mock('@/features/cashVault.features', () => ({
  useCashVault: vi.fn(),
  useUpdateCashVault: vi.fn()
}))

const getCashVaultMock = vi.mocked(useCashVault)
const updateCashVaultMock = vi.mocked(useUpdateCashVault)

const denominations = { '1000': 1, '500': 0, '200': 0, '100': 0, '50': 0, '20': 0, '10': 0, '5': 0, '2': 0, '1': 0, '0.5': 0 }

describe('CashVault', () => {
  afterEach(() => cleanup())

  it('muestra el total arriba y la última actualización debajo', () => {
    getCashVaultMock.mockReturnValue({
      data: {
        date: '2026-11-17',
        denominations,
        total: 1000,
        updatedAt: '2026-11-18T05:30:00.000Z'
      },
      isLoading: false
    } as any)
    updateCashVaultMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)

    render(<CashVault />)

    expect(screen.getByText('Total')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Total de caja' })).toHaveTextContent('$1,000.00')
    expect(screen.getByText('Última actualización: 17/11/2026, 23:30')).toBeInTheDocument()
    expect(screen.queryByText(/Ciudad de México/i)).not.toBeInTheDocument()
  })

  it('muestra sin registro cuando no hay una actualización guardada', () => {
    getCashVaultMock.mockReturnValue({ data: null, isLoading: false } as any)
    updateCashVaultMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)

    render(<CashVault />)

    expect(screen.getByText('Última actualización: Sin registro')).toBeInTheDocument()
  })

  it('conserva el layout responsive de caja', () => {
    getCashVaultMock.mockReturnValue({
      data: { date: '2026-11-17', denominations, total: 1000, updatedAt: null },
      isLoading: false
    } as any)
    updateCashVaultMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)

    render(<CashVault />)

    expect(screen.getByText('Total').closest('[data-slot="card"]')).toHaveClass('w-full')
    expect(screen.getByRole('button', { name: 'Guardar caja fuerte' })).toHaveClass('w-full', 'sm:w-auto')
    expect(screen.getByRole('spinbutton', { name: 'Cantidad de $1,000.00' })).toHaveClass('h-10', 'min-w-0', 'bg-transparent')
  })
})
