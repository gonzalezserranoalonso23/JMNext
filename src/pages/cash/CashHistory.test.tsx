import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CashHistory from './CashHistory'
import {
  useCashHistory,
  useDeleteCashHistoryRecord
} from '@/features/cash.features'

vi.mock('@/features/cash.features', () => ({
  useCashHistory: vi.fn(),
  useDeleteCashHistoryRecord: vi.fn()
}))

const fetchNextPage = vi.fn()
const deleteRegisterMock = vi.fn()

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

const makeHistoryPage = (hasNextPage) => ({
  data: [
    {
      _id: 'register-1',
      openAt: '2026-12-01T16:00:00.000Z',
      closeAt: '2026-12-02T01:00:00.000Z',
      openingDenominations: { 100: 5 },
      closingDenominations: { 100: 4 },
      OpenAmount: 500,
      ClosedAmount: 400,
      YompRegisterOpened: 0,
      YompRegisterClosed: 450,
      openedBy: { fullName: 'Ana' },
      closedBy: { fullName: 'Luis' },
      isOpen: false
    }
  ],
  total: hasNextPage ? 21 : 1,
  page: 1,
  hasNextPage
})

const mockHistory = (hasNextPage) => {
  vi.mocked(useCashHistory).mockReturnValue({
    data: { pages: [makeHistoryPage(hasNextPage)] },
    isLoading: false,
    isError: false,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage: false
  } as any)
  vi.mocked(useDeleteCashHistoryRecord).mockReturnValue({
    mutate: deleteRegisterMock,
    isPending: false
  } as any)
}

describe('CashHistory', () => {
  it('muestra apertura, cierre, denominaciones e importes registrados', () => {
    mockHistory(false)

    render(<CashHistory />)

    const card = screen.getByRole('article')
    expect(card.parentElement).toHaveClass('md:hidden')
    expect(within(card).getByText('Usuario apertura')).toBeInTheDocument()
    expect(within(card).getByText('Usuario cierre')).toBeInTheDocument()
    expect(within(card).getByText('Ana')).toBeInTheDocument()
    expect(within(card).getByText('Luis')).toBeInTheDocument()
    expect(within(card).getByText('$100 × 5')).toBeInTheDocument()
    expect(within(card).getByText('$100 × 4')).toBeInTheDocument()
    expect(
      within(card).getByText('Total contado (apertura)')
    ).toBeInTheDocument()
    expect(
      within(card).getByText('Registro Yomp (apertura)')
    ).toBeInTheDocument()
    expect(
      within(card).getByText('Total contado (cierre)')
    ).toBeInTheDocument()
    expect(
      within(card).getByText('Registro Yomp (cierre)')
    ).toBeInTheDocument()
    expect(screen.getByRole('table').parentElement?.parentElement).toHaveClass(
      'md:block'
    )
    expect(screen.queryByText('Diferencia')).not.toBeInTheDocument()
  })

  it('muestra el número de registros y permite cargar la siguiente página', () => {
    mockHistory(true)

    render(<CashHistory />)

    expect(screen.getByText('Mostrando 1 de 21 cierres')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }))
    expect(fetchNextPage).toHaveBeenCalledOnce()
  })

  it('confirma antes de eliminar un registro', () => {
    mockHistory(false)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<CashHistory />)

    fireEvent.click(
      screen.getAllByRole('button', { name: /Eliminar registro del/ })[0]
    )

    expect(confirm).toHaveBeenCalledWith(
      '¿Eliminar este registro de caja? Esta acción no se puede deshacer.'
    )
    expect(deleteRegisterMock).toHaveBeenCalledWith('register-1')
  })

  it('no elimina el registro si se cancela la confirmación', () => {
    mockHistory(false)
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    render(<CashHistory />)

    fireEvent.click(
      screen.getAllByRole('button', { name: /Eliminar registro del/ })[0]
    )

    expect(deleteRegisterMock).not.toHaveBeenCalled()
  })
})
