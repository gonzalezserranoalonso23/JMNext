import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRecordMovements } from '@/services/recordMovements.services'
import RecordMovements from './RecordMovements'

vi.mock('@/services/recordMovements.services', () => ({
  createRecordMovement: vi.fn(),
  deleteRecordMovement: vi.fn(),
  getRecordMovementSummary: vi.fn(),
  getRecordMovements: vi.fn(),
  updateRecordMovement: vi.fn()
}))

const getRecordMovementsMock = vi.mocked(getRecordMovements)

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

  it('keeps Hasta equal to or later than Desde', async () => {
    getRecordMovementsMock.mockResolvedValue([])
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
      expect(getRecordMovementsMock).toHaveBeenLastCalledWith({
        from: '2026-12-31',
        to: '2026-12-31',
        type: ''
      })
    )
  })
})
