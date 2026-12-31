import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Home from './Home'

const { pendingTasks } = vi.hoisted(() => ({
  pendingTasks: {
    tasks: [{ _id: 'task-1', title: 'Revisar bodega' }],
    total: 1
  }
}))
const currentUserQuery = vi.hoisted(() => ({
  data: null as { isAdmin: boolean } | null,
  isLoading: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn()
}))

vi.mock('@/features/users.features', () => ({
  useGetCurrentUser: () => currentUserQuery
}))

vi.mock('./components/TodaySuppliers', () => ({
  default: () => <><h2>Levantar pedido hoy</h2><h2>Entregan hoy</h2></>
}))

vi.mock('./components/CashBalanceDashboard', () => ({
  default: () => <section aria-label="En caja">En caja</section>
}))

vi.mock('@/features/tasks.features', () => ({
  useGetPendingTasks: () => pendingTasks
}))

vi.mock('@/pages/attendance/Attendance', () => ({
  AttendancePunch: () => <div>Checador</div>
}))

describe('Inicio de Staff', () => {
  afterEach(cleanup)
  beforeEach(() => {
    currentUserQuery.data = { isAdmin: false }
    currentUserQuery.isLoading = false
    currentUserQuery.isError = false
    currentUserQuery.isFetching = false
    currentUserQuery.refetch.mockClear()
    pendingTasks.tasks = [{ _id: 'task-1', title: 'Revisar bodega' }]
    pendingTasks.total = 1
  })

  it('muestra el checador y una tarjeta compacta cuando hay pendientes', async () => {
    render(<Home />)

    expect(await screen.findByText('Checador')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Levantar pedido hoy' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Entregan hoy' })).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'Registrar entrada' }).querySelector('svg')
    ).toHaveAttribute('aria-hidden', 'true')
    expect(
      screen.getByRole('heading', { name: 'Pendientes' }).querySelector('svg')
    ).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('1 por atender')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Ver pendientes' })
    ).toHaveAttribute('href', '/todolist')
  })

  it('muestra la tarjeta vacía cuando no hay pendientes', async () => {
    pendingTasks.tasks = []
    pendingTasks.total = 0

    render(<Home />)

    expect(await screen.findByText('Checador')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Pendientes' })).toBeTruthy()
    expect(screen.getByText('No tienes pendientes por atender.')).toBeTruthy()
  })

  it('permite reintentar cuando falla la carga del perfil', () => {
    currentUserQuery.data = null
    currentUserQuery.isError = true

    render(<Home />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo cargar tu información.'
    )
    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }))
    expect(currentUserQuery.refetch).toHaveBeenCalledOnce()
  })
})
