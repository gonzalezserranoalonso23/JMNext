import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CashHistory from './CashHistory'
import {
  useCashHistory,
  useDeleteLatestCashRegister
} from '@/features/cash.features'

vi.mock('@/features/cash.features', () => ({
  useCashHistory: vi.fn(),
  useDeleteLatestCashRegister: vi.fn()
}))

const fetchNextPage = vi.fn()
const deleteMutation = vi.fn()

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('CashHistory', () => {
  it('confirms deletion of the most recent unfiltered close', () => {
    vi.mocked(useCashHistory).mockReturnValue({
      data: {
        pages: [
          {
            data: [
              {
                _id: '507f1f77bcf86cd799439011',
                date: '2026-12-01',
                openingTotal: 100,
                cashSales: 200,
                cashIn: 0,
                cashOut: 0,
                closingTotal: 300,
                difference: 0
              }
            ],
            total: 1,
            page: 1,
            hasNextPage: false
          }
        ]
      },
      isLoading: false,
      isError: false,
      fetchNextPage,
      hasNextPage: false,
      isFetchingNextPage: false
    } as any)
    vi.mocked(useDeleteLatestCashRegister).mockReturnValue({
      mutate: deleteMutation,
      isPending: false
    } as any)
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<CashHistory />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar último cierre' })
    )

    expect(window.confirm).toHaveBeenCalledWith(
      expect.stringContaining('2026-12-01')
    )
    expect(deleteMutation).toHaveBeenCalledWith('507f1f77bcf86cd799439011')
  })

  it('shows the next-page fallback and loads more records', () => {
    vi.mocked(useCashHistory).mockReturnValue({
      data: {
        pages: [
          {
            data: [
              {
                _id: 'register-1',
                date: '2026-12-01',
                openingTotal: 100,
                cashSales: 200,
                cashIn: 0,
                cashOut: 0,
                closingTotal: 300,
                difference: 0
              }
            ],
            total: 21,
            page: 1,
            hasNextPage: true
          }
        ]
      },
      isLoading: false,
      isError: false,
      fetchNextPage,
      hasNextPage: true,
      isFetchingNextPage: false
    } as any)
    vi.mocked(useDeleteLatestCashRegister).mockReturnValue({
      mutate: deleteMutation,
      isPending: false
    } as any)

    render(<CashHistory />)

    expect(screen.getByText('Mostrando 1 de 21 cierres')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }))
    expect(fetchNextPage).toHaveBeenCalledOnce()
  })
})
