import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Cash from './Cash'
import {
  useAddCashMovement,
  useCloseCashRegister,
  useCashHistory,
  useCurrentCashRegister,
  useOpenCashRegister
} from '@/features/cash.features'

vi.mock('@/features/cash.features', () => ({
  useAddCashMovement: vi.fn(),
  useCloseCashRegister: vi.fn(),
  useCashHistory: vi.fn(),
  useCurrentCashRegister: vi.fn(),
  useOpenCashRegister: vi.fn()
}))

const currentCashMock = vi.mocked(useCurrentCashRegister)
const addMovementMock = vi.mocked(useAddCashMovement)
const openCashMock = vi.mocked(useOpenCashRegister)
const closeCashMock = vi.mocked(useCloseCashRegister)
const historyMock = vi.mocked(useCashHistory)

describe('Caja', () => {
  afterEach(() => vi.clearAllMocks())

  it('permite contar el fondo y abrir la caja', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()
    currentCashMock.mockReturnValue({
      data: { register: null },
      isLoading: false,
      isError: false
    } as any)
    openCashMock.mockReturnValue({ mutate, isPending: false } as any)
    closeCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    addMovementMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    historyMock.mockReturnValue({ data: [] } as any)

    render(<Cash />)
    await user.type(screen.getByLabelText('Cantidad de $100'), '5')
    expect(screen.getAllByText('$500.00').length).toBeGreaterThanOrEqual(2)

    await user.click(screen.getByRole('button', { name: 'Abrir caja' }))

    expect(mutate).toHaveBeenCalledWith({ 100: '5' })
  })

  it('calcula el esperado y confirma el cierre', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()
    currentCashMock.mockReturnValue({
      data: { register: { _id: 'register-1', openingTotal: 500 } },
      isLoading: false,
      isError: false
    } as any)
    openCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    closeCashMock.mockReturnValue({ mutate, isPending: false } as any)
    const addMovement = vi.fn()
    addMovementMock.mockReturnValue({ mutate: addMovement, isPending: false } as any)
    historyMock.mockReturnValue({ data: [] } as any)

    render(<Cash />)
    await user.type(screen.getByLabelText('Concepto'), 'Gasto de proveedor')
    await user.type(screen.getByLabelText('Importe'), '100')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(addMovement).toHaveBeenCalledWith(
      { type: 'out', concept: 'Gasto de proveedor', amount: 100, notes: '' },
      expect.any(Object)
    )
    await user.type(screen.getByLabelText('Ventas en efectivo'), '1100')
    await user.type(screen.getByLabelText('Cantidad de $100'), '16')

    expect(screen.getAllByText('$1,600.00').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('$0.00').length).toBeGreaterThanOrEqual(1)
    await user.click(screen.getByRole('button', { name: 'Confirmar cierre' }))

    expect(mutate).toHaveBeenCalledWith({
      id: 'register-1',
      closingDenominations: { 100: '16' },
      cashSales: 1100
    })
  })

  it('conserva un layout adaptable para móvil y escritorio', () => {
    currentCashMock.mockReturnValue({
      data: { register: null },
      isLoading: false,
      isError: false
    } as any)
    openCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    closeCashMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    addMovementMock.mockReturnValue({ mutate: vi.fn(), isPending: false } as any)
    historyMock.mockReturnValue({ data: [] } as any)

    render(<Cash />)

    expect(screen.getByText('Denominación').parentElement).toHaveClass(
      'sm:grid-cols-[minmax(0,1fr)_9rem_minmax(5rem,auto)]'
    )
    expect(screen.getByRole('heading', { name: 'Caja' }).closest('section')).toHaveClass(
      'max-w-5xl'
    )
  })
})
