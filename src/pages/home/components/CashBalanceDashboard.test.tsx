import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRecordMovementSummary } from '@/services/recordMovements.services'
import CashBalanceDashboard from './CashBalanceDashboard'

vi.mock('@/services/recordMovements.services', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/recordMovements.services')>()),
  getRecordMovementSummary: vi.fn()
}))

const summaryMock = vi.mocked(getRecordMovementSummary)

const renderDashboard = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <CashBalanceDashboard />
    </QueryClientProvider>
  )
}

describe('CashBalanceDashboard', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('muestra el saldo devuelto por el servicio', async () => {
    summaryMock.mockResolvedValue({ balance: 75.25 })

    renderDashboard()

    expect(await screen.findByText('$75.25')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /^En caja/ }).querySelector('svg')
    ).toHaveAttribute('aria-hidden', 'true')
  })

  it('no inventa saldo en error y permite reintentar', async () => {
    const user = userEvent.setup()
    summaryMock
      .mockRejectedValueOnce(new Error('No se pudo conectar'))
      .mockResolvedValueOnce({ balance: 12 })

    renderDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el saldo de caja.'
    )
    expect(screen.queryByText('$0.00')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /reintentar/i }))

    expect(await screen.findByText('$12.00')).toBeInTheDocument()
  })
})
