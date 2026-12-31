import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PayrollCatalog from './PayrollCatalog'
import { deletePayment, getHourTypes, getPayments, savePayment } from '@/services/payroll.services'
import { getAssignableUsers } from '@/services/users.services'
import { getNavLinks } from '@/components/organisms/navLinks'

vi.mock('@/services/payroll.services', () => ({
  getHourTypes: vi.fn(), getPayments: vi.fn(), savePayment: vi.fn(), saveHourType: vi.fn(), markPaymentPaid: vi.fn(), deletePayment: vi.fn()
}))
vi.mock('@/services/users.services', () => ({ getAssignableUsers: vi.fn() }))

const paidPayment = {
  _id: 'payment1',
  user: { _id: 'user1', username: 'ana', fullName: 'Ana' },
  periodStart: '2026-12-01',
  periodEnd: '2026-12-03',
  items: [{
    type_salary_hour: { _id: 'type1', type: 'Hora normal', amout: 50 },
    hours: 2,
    amount: 100
  }],
  amount: 100,
  status: 'pagado' as const,
  paidAt: '2026-12-03T12:00:00.000Z'
}

const renderCatalog = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
    <PayrollCatalog paymentMode />
  </QueryClientProvider>
)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getHourTypes).mockResolvedValue([{ _id: 'type1', type: 'Hora normal', amout: 50 }, { _id: 'type2', type: 'Hora extra', amout: 100 }])
  vi.mocked(getAssignableUsers).mockResolvedValue([{ _id: 'user1', username: 'ana', fullName: 'Ana' }])
  vi.mocked(getPayments).mockResolvedValue({ data: [], total: 0, hasNextPage: false })
  vi.mocked(deletePayment).mockResolvedValue(undefined)
  vi.mocked(savePayment).mockResolvedValue({
    _id: 'payment-1',
    user: null,
    amount: 0,
    status: 'pendiente',
    paidAt: ''
  })
})
afterEach(() => vi.restoreAllMocks())

describe('payroll catalogs', () => {
  it('keeps payments in admin Reports and hides the paused hour-type catalog', () => {
    const reports = getNavLinks(true).find((link) => link.label === 'Reportes')
    expect(reports?.children?.map((link) => link.to)).toContain('/payment-history')
    expect(JSON.stringify(getNavLinks(true))).not.toContain('/hour-types')
    expect(JSON.stringify(getNavLinks(false))).not.toContain('/hour-types')
    expect(JSON.stringify(getNavLinks(false))).not.toContain('/payment-history')
  })

  it('adds and removes hour concepts and saves both types with a period', async () => {
    const user = userEvent.setup()
    renderCatalog()
    const add = screen.getByRole('button', { name: 'Registrar pago' })
    await waitFor(() => expect(add).toBeEnabled())
    await user.click(add)
    fireEvent.change(screen.getByLabelText('Del día'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('Al día'), { target: { value: '2026-12-03' } })
    await user.click(screen.getByLabelText('Usuario'))
    await user.click(await screen.findByRole('option', { name: 'Ana' }))
    await user.click(screen.getByLabelText('Tipo de hora 1'))
    await user.click(await screen.findByRole('option', { name: /Hora extra/ }))
    await user.type(screen.getByLabelText('Cantidad de horas 1'), '2.5')
    const amount = screen.getByLabelText('Importe 1 (MXN)')
    expect(amount).toHaveValue(250)
    await user.clear(amount)
    await user.type(amount, '275')
    await user.click(screen.getByRole('button', { name: 'Agregar horas' }))
    await user.click(screen.getByLabelText('Tipo de hora 2'))
    await user.click(await screen.findByRole('option', { name: /Hora normal/ }))
    await user.type(screen.getByLabelText('Cantidad de horas 2'), '3')
    expect(screen.getByLabelText('Importe 2 (MXN)')).toHaveValue(150)
    expect(screen.getByRole('status')).toHaveTextContent('425.00')
    await user.click(screen.getByRole('button', { name: 'Agregar horas' }))
    await user.click(screen.getByRole('button', { name: 'Quitar concepto 3' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(savePayment).toHaveBeenCalledWith(expect.objectContaining({ user: 'user1', periodStart: '2026-12-01', periodEnd: '2026-12-03', items: [{ type_salary_hour: 'type2', hours: 2.5, amount: 275 }, { type_salary_hour: 'type1', hours: 3, amount: 150 }] }), undefined))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('preserves an existing paid amount when editing and keeps the modal open after an error', async () => {
    vi.mocked(getPayments).mockResolvedValue({ data: [{ _id: 'payment1', user: { _id: 'user1', username: 'ana' }, type_salary_hour: { _id: 'type1', type: 'Hora normal', amout: 50 }, hours: 2, amount: 80, status: 'pendiente', paidAt: '2026-12-03T12:00:00.000Z' }], total: 1, hasNextPage: false })
    vi.mocked(savePayment).mockRejectedValue({ response: { data: { message: 'No se pudo guardar el pago' } } })
    const user = userEvent.setup()
    renderCatalog()
    const edit = await screen.findByRole('button', { name: 'Editar' })
    await waitFor(() => expect(edit).toBeEnabled())
    await user.click(edit)
    expect(screen.getByLabelText('Importe 1 (MXN)')).toHaveValue(80)
    expect(screen.getByLabelText('Del día')).toHaveValue('')
    fireEvent.change(screen.getByLabelText('Del día'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('Al día'), { target: { value: '2026-12-03' } })
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar el pago')
    expect(screen.getByLabelText('Importe 1 (MXN)')).toHaveValue(80)
  })

  it('keeps a payment history when its deletion is cancelled', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    vi.mocked(getPayments).mockResolvedValue({
      data: [paidPayment],
      total: 1,
      hasNextPage: false
    })

    renderCatalog()

    const [deleteButton] = await screen.findAllByRole('button', {
      name: /Eliminar pago de Ana/
    })
    if (!deleteButton) throw new Error('No se encontró el botón para eliminar')
    await user.click(deleteButton)

    expect(confirm).toHaveBeenCalledWith(
      expect.stringContaining('Esta acción es permanente')
    )
    expect(deletePayment).not.toHaveBeenCalled()
  })

  it('deletes a paid history after confirmation and refreshes the list', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(getPayments)
      .mockResolvedValueOnce({
        data: [paidPayment],
        total: 1,
        hasNextPage: false
      })
      .mockResolvedValueOnce({ data: [], total: 0, hasNextPage: false })

    renderCatalog()

    const [deleteButton] = await screen.findAllByRole('button', {
      name: /Eliminar pago de Ana/
    })
    if (!deleteButton) throw new Error('No se encontró el botón para eliminar')
    await user.click(deleteButton)

    expect(confirm).toHaveBeenCalledWith(
      expect.stringContaining('Ana del período 01/12/2026 – 03/12/2026')
    )
    await waitFor(() =>
      expect(deletePayment).toHaveBeenCalledWith('payment1', expect.anything())
    )
    expect(await screen.findByText('0 pagos · Página 1')).toBeInTheDocument()
  })
})
