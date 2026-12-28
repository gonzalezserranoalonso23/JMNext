import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Home from './Home'

const { pendingTasks } = vi.hoisted(() => ({
  pendingTasks: {
    tasks: [{ _id: 'task-1', title: 'Revisar bodega' }],
    total: 1
  }
}))

vi.mock('@/features/users.features', () => ({
  useGetCurrentUser: () => ({
    data: { isAdmin: false },
    isLoading: false
  })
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
    pendingTasks.tasks = [{ _id: 'task-1', title: 'Revisar bodega' }]
    pendingTasks.total = 1
  })

  it('muestra el checador y una tarjeta compacta cuando hay pendientes', async () => {
    render(<Home />)

    expect(await screen.findByText('Checador')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Levantar pedido hoy' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Entregan hoy' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Pendientes' })).toBeTruthy()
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
})
