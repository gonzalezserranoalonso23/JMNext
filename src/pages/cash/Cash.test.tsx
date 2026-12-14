import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Cash from './Cash'
import {
  useCloseCashRegister,
  useCurrentCashRegister,
  useOpenCashRegister
} from '@/features/cash.features'

vi.mock('@/features/cash.features', () => ({
  useCloseCashRegister: vi.fn(),
  useCurrentCashRegister: vi.fn(),
  useOpenCashRegister: vi.fn()
}))

const currentCashMock = vi.mocked(useCurrentCashRegister)
const openCashMock = vi.mocked(useOpenCashRegister)
const closeCashMock = vi.mocked(useCloseCashRegister)

describe('Caja', () => {
  afterEach(() => vi.clearAllMocks())

  it('abre caja con conteo y captura YompRegisterOpened por separado', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()
    currentCashMock.mockReturnValue({
      data: { register: null },
      isLoading: false,
      isError: false
    } as any)
    openCashMock.mockReturnValue({ mutate, isPending: false } as any)
    closeCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)

    render(<Cash />)
    await user.type(screen.getByLabelText('Cantidad de $100'), '5')
    await user.type(screen.getByLabelText('Registro Yomp'), '0')
    await user.click(screen.getByRole('button', { name: 'Abrir caja' }))

    expect(mutate).toHaveBeenCalledWith({
      openingDenominations: { 100: 5 },
      YompRegisterOpened: 0
    })
    expect(screen.queryByText('Movimientos de caja')).not.toBeInTheDocument()
  })

  it('cierra caja calculando ClosedAmount y capturando YompRegisterClosed aparte', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()
    currentCashMock.mockReturnValue({
      data: {
        register: {
          _id: 'register-1',
          openAt: '2026-12-14T16:00:00.000Z',
          OpenAmount: 500,
          YompRegisterOpened: 0,
          openedBy: { fullName: 'Ana' }
        }
      },
      isLoading: false,
      isError: false
    } as any)
    openCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    closeCashMock.mockReturnValue({ mutate, isPending: false } as any)

    render(<Cash />)
    await user.type(screen.getByLabelText('Cantidad de $100'), '25')
    expect(
      screen.getByRole('heading', { name: 'Cerrar caja', level: 1 })
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Registro Yomp'), '2000')
    await user.click(screen.getByRole('button', { name: 'Cerrar caja' }))

    expect(mutate).toHaveBeenCalledWith({
      id: 'register-1',
      closingDenominations: { 100: 25 },
      YompRegisterClosed: 2000
    })
    expect(screen.getByText('Total contado')).toBeInTheDocument()
    expect(screen.getAllByText('$2,500.00')).toHaveLength(2)
    expect(screen.queryByLabelText('Ventas en efectivo')).not.toBeInTheDocument()
  })

  it('conserva un layout adaptable para móvil y escritorio', () => {
    currentCashMock.mockReturnValue({
      data: { register: null },
      isLoading: false,
      isError: false
    } as any)
    openCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    closeCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)

    render(<Cash />)

    expect(screen.getByText('Denominación').parentElement).toHaveClass(
      'sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]'
    )
    expect(
      screen.getByRole('heading', { name: 'Abrir caja', level: 1 }).closest('section')
    ).toHaveClass('max-w-5xl')
  })
})
