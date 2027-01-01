import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { todayMexicoCity } from '@/utils/dateDisplay'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCashVault, updateCashVault } from '@/services/cashVault.services'
import type { CashVault as CashVaultRecord } from '@/services/cashVault.services'
import CashVault from './CashVault'

vi.mock('@/services/cashVault.services', () => ({
  getCashVault: vi.fn(),
  updateCashVault: vi.fn()
}))

const getCashVaultMock = vi.mocked(getCashVault)
const updateCashVaultMock = vi.mocked(updateCashVault)

const denominations = { '1000': 1, '500': 0, '200': 0, '100': 0, '50': 0, '20': 0, '10': 0, '5': 0, '2': 0, '1': 0, '0.5': 0 }
const vault: CashVaultRecord = {
  _id: 'vault-1',
  date: '2026-11-17',
  denominations,
  total: 1000,
  updatedAt: '2026-11-18T05:30:00.000Z'
}

const renderCashVault = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
      })}
    >
      <CashVault />
    </QueryClientProvider>
  )

describe('CashVault', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    updateCashVaultMock.mockResolvedValue(vault)
  })

  it('no permite sobrescribir un conteo que no se pudo consultar', async () => {
    getCashVaultMock.mockRejectedValueOnce(new Error('Sin conexión'))
    renderCashVault()
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo consultar')
    expect(screen.getByRole('button', { name: 'Guardar caja fuerte' })).toBeDisabled()
  })

  it('guarda con la versión que se usó al editar', async () => {
    const date = todayMexicoCity()
    getCashVaultMock.mockResolvedValue({ ...vault, date })
    renderCashVault()
    await screen.findByText(/Última actualización: 17/)
    fireEvent.click(screen.getByRole('button', { name: 'Agregar uno de $1,000.00' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar caja fuerte' }))
    await waitFor(() => expect(updateCashVaultMock.mock.calls[0]?.[0]).toEqual({
      date, expectedUpdatedAt: vault.updatedAt, denominations: { ...denominations, '1000': 2 }
    }))
  })

  it('muestra el total arriba y la última actualización debajo', async () => {
    getCashVaultMock.mockResolvedValue(vault)

    renderCashVault()

    expect(screen.getByText('Total')).toBeInTheDocument()
    await screen.findByText('Última actualización: 17/11/2026, 23:30')
    expect(screen.getByRole('status', { name: 'Total de caja' })).toHaveTextContent('$1,000.00')
    expect(screen.queryByText(/Ciudad de México/i)).not.toBeInTheDocument()
  })

  it('muestra sin registro cuando no hay una actualización guardada', async () => {
    getCashVaultMock.mockResolvedValue(null)

    renderCashVault()

    expect(await screen.findByText('Última actualización: Sin registro')).toBeInTheDocument()
  })

  it('conserva el layout responsive de caja', async () => {
    getCashVaultMock.mockResolvedValue({ ...vault, updatedAt: null })

    renderCashVault()

    await screen.findByText('Última actualización: Sin registro')
    expect(screen.getByText('Total').closest('[data-slot="card"]')).toHaveClass('w-full')
    expect(screen.getByRole('button', { name: 'Guardar caja fuerte' })).toHaveClass('w-full', 'sm:w-auto')
    expect(screen.getByRole('spinbutton', { name: 'Cantidad de $1,000.00' })).toHaveClass('h-10', 'min-w-0', 'bg-transparent')
  })
})
