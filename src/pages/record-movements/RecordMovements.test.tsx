import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getMovementReport } from '@/services/recordMovements.services'
import { formatAmount } from '@/utils/cash'
import RecordMovements from './RecordMovements'

vi.mock('@/services/recordMovements.services', () => ({
  createRecordMovement: vi.fn(),
  deleteRecordMovement: vi.fn(),
  getRecordMovementSummary: vi.fn(),
  getMovementReport: vi.fn(),
  updateRecordMovement: vi.fn()
}))

const getMovementReportMock = vi.mocked(getMovementReport)

const renderHistory = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <RecordMovements />
    </QueryClientProvider>
  )
}

describe('RecordMovements date range', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('keeps full-period totals when loading another page', async () => {
    const row = { _id: 'a', type: 'entrada' as const, date: '2026-12-01', amount: 10, description: 'Primero', createdAt: '2026-12-01T12:00:00Z' }
    getMovementReportMock
      .mockResolvedValueOnce({ data: [row], nextCursor: 'older', totals: { entries: 6500, exits: 500 } })
      .mockResolvedValueOnce({ data: [{ ...row, _id: 'b', description: 'Segundo' }], nextCursor: null })
    renderHistory()
    expect(await screen.findByText(formatAmount(1200))).toBeInTheDocument()
    fireEvent.click(screen.getByText('Cargar más'))
    expect(await screen.findByText(/Segundo/)).toBeInTheDocument()
    expect(getMovementReportMock).toHaveBeenLastCalledWith(expect.anything(), 'older', expect.anything())
    expect(screen.getByText(formatAmount(6000))).toBeInTheDocument()
    expect(screen.getByText(formatAmount(1200))).toBeInTheDocument()
  })

  it('does not report zero or an empty period when loading fails', async () => {
    getMovementReportMock.mockRejectedValueOnce(new Error('Error'))
    renderHistory()
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar')
    expect(screen.queryByText(formatAmount(0))).toBeNull()
    expect(screen.queryByText('No hay movimientos registrados.')).toBeNull()
  })

  it('keeps Hasta equal to or later than Desde', async () => {
    getMovementReportMock.mockResolvedValue({ data: [], nextCursor: null, totals: { entries: 0, exits: 0 } })
    renderHistory()

    const from = screen.getByLabelText('Desde')
    const to = screen.getByLabelText('Hasta')

    fireEvent.change(from, { target: { value: '2026-12-31' } })
    expect(to).toHaveAttribute('min', '2026-12-31')

    fireEvent.change(to, { target: { value: '2026-12-30' } })
    expect(to).toHaveValue('')

    fireEvent.change(to, { target: { value: '2026-12-31' } })
    fireEvent.change(from, { target: { value: '2027-01-01' } })
    expect(from).toHaveValue('2026-12-31')
    expect(from).toHaveAttribute('max', '2026-12-31')

    await waitFor(() =>
      expect(getMovementReportMock).toHaveBeenLastCalledWith({
        from: '2026-12-31',
        to: '2026-12-31',
        type: ''
      }, '', expect.anything())
    )
  })
})
