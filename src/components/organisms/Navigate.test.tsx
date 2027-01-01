import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Navigate from './Navigate'
import { getNavLinks } from './navLinks'

const auth = vi.hoisted(() => ({
  haveSchedule: true,
  isAdmin: true
}))
const notifications = vi.hoisted(() => ({
  showNotifications: false,
  requestPermission: vi.fn()
}))

vi.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { logOut: () => void; isAdmin: boolean }) => unknown) =>
    selector({
      logOut: vi.fn(),
      isAdmin: auth.isAdmin
    })
}))

vi.mock('@/features/tasks.features', () => ({
  useGetPendingTasks: () => ({ data: [] })
}))

vi.mock('@/features/users.features', () => ({
  useGetCurrentUser: () => ({
    data: {
      haveSchedule: auth.haveSchedule,
      isAdmin: auth.isAdmin
    }
  })
}))

vi.mock('@/hooks/useTaskNotifications', () => ({
  default: () => notifications
}))

vi.mock('@/services/users.services', () => ({
  logout: vi.fn()
}))

vi.mock('@/pages/home/components/ProductLookup', () => ({
  default: () => null
}))

vi.mock('@/components/organisms/AccountProfile', () => ({
  default: () => null
}))

const renderNav = (_initialPath = '/home') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Navigate />
    </QueryClientProvider>
  )

describe('Navigate de administrador', () => {
  afterEach(() => {
    cleanup()
    auth.haveSchedule = true
    auth.isAdmin = true
    notifications.showNotifications = false
  })

  it('muestra el nombre accesible de la aplicación', () => {
    renderNav('/daily-information')

    expect(screen.getByRole('link', { name: 'JM Panel' })).toBeInTheDocument()
  })

  it('muestra la navegación administrativa en el orden definido', () => {
    const labels = getNavLinks(true).map((link) => link.label)

    expect(labels).toEqual([
      'Inicio',
      'Movimientos',
      'Pendientes',
      'Información',
      'Productos',
      'Proveedores',
      'Caja',
      'Reportes'
    ])
  })

  it('muestra iconos en los enlaces de escritorio y el menú Reportes', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderNav()

    const navigation = screen.getByRole('navigation', {
      name: 'Navegación principal'
    })
    expect(
      within(navigation)
        .getByRole('link', { name: 'Productos' })
        .querySelector('svg')
    ).toBeInTheDocument()

    const reportsButton = within(navigation).getByRole('button', {
      name: 'Reportes'
    })
    expect(reportsButton.querySelector('svg')).toBeInTheDocument()
    await user.click(reportsButton)
    expect(
      screen.getByRole('link', { name: 'Ventas' }).querySelector('svg')
    ).toBeInTheDocument()
  })

  it('muestra iconos en las opciones del menú móvil', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const { rerender } = renderNav()

    await user.click(screen.getByRole('button', { name: 'Más' }))
    const moreMenu = screen.getByRole('dialog', { name: 'Más opciones' })
    expect(moreMenu).toHaveClass('fixed', 'top-0', 'translate-y-0')
    const title = within(moreMenu).getByRole('heading', { name: 'Más opciones' })
    expect(title.closest('[data-slot="dialog-body"]')).toBeNull()
    const reportsButton = within(moreMenu).getByRole('button', {
      name: 'Reportes'
    })
    expect(reportsButton.querySelector('svg')).toBeInTheDocument()
    await user.click(reportsButton)
    expect(within(moreMenu).getByRole('link', { name: 'Ventas' })).toBeTruthy()
    const payments = within(moreMenu).getByRole('link', { name: 'Historial de pagos' })
    expect(payments).toHaveAttribute('href', '/payment-history')
    expect(payments.closest('[data-slot="dialog-body"]')).toHaveClass('overflow-y-auto', 'min-h-0')
    rerender(<QueryClientProvider client={new QueryClient()}><Navigate /></QueryClientProvider>)
    expect(payments).toBeInTheDocument()
  })

  it('Reportes abre Ventas y Asistencias', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderNav()

    expect(screen.queryByRole('link', { name: 'Asistencias' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Reportes' }))

    expect(screen.getByRole('link', { name: 'Ventas' })).toHaveAttribute(
      'href',
      '/reports'
    )
    expect(screen.getByRole('link', { name: 'Asistencias' })).toHaveAttribute(
      'href',
      '/attendance'
    )
    expect(screen.queryByRole('link', { name: 'Bajo stock' })).toBeNull()
  })

  it('Reportes sigue mostrando Asistencias aunque no haya horario', async () => {
    auth.haveSchedule = false
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderNav()

    await user.click(screen.getByRole('button', { name: 'Reportes' }))

    expect(screen.getByRole('link', { name: 'Ventas' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Asistencias' })).toHaveAttribute(
      'href',
      '/attendance'
    )
    expect(screen.queryByRole('link', { name: 'Bajo stock' })).toBeNull()
  })

  it('cierra el diálogo móvil con Escape y devuelve el foco al activador', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderNav()

    const trigger = screen.getByRole('button', { name: 'Más' })
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Más opciones' })
    await user.click(within(dialog).getByRole('button', { name: 'Reportes' }))
    expect(within(dialog).getByRole('link', { name: 'Historial de pagos' })).toBeVisible()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog', { name: 'Más opciones' })).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('staff ve sus opciones operativas sin reportes administrativos', () => {
    auth.isAdmin = false
    renderNav()

    expect(screen.queryByRole('button', { name: 'Reportes' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Catálogo' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'Inicio' })[0]).toHaveAttribute(
      'href',
      '/home'
    )
    expect(screen.queryByRole('link', { name: 'Salidas' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Entradas' })).toBeNull()
    expect(
      screen.getAllByRole('link', { name: 'Productos' })[0]
    ).toHaveAttribute('href', '/products')
    expect(
      screen.getAllByRole('link', { name: 'Proveedores' })[0]
    ).toHaveAttribute('href', '/suppliers')
    expect(screen.queryByRole('link', { name: 'Asistencias' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Información' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Caja' })).toHaveAttribute(
      'href',
      '/cash'
    )
  })

  it('oculta Asistencias a Staff sin horario', () => {
    auth.isAdmin = false
    auth.haveSchedule = false
    renderNav()

    expect(screen.queryByRole('link', { name: 'Asistencias' })).toBeNull()
  })
})
