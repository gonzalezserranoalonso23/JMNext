import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/atoms/tooltip'
import AccountProfile from './AccountProfile'

interface ProfileFixture {
  username: string
  fullName?: string
  email?: string
  isAdmin?: boolean
  haveSchedule?: boolean
  salary?: number
  payment?: {
    amount?: number
    date: string
    isToday?: boolean
  } | null
  schedule?: Record<string, { enabled?: boolean; start?: string; end?: string }>
}

const profile = vi.hoisted<{
  data: ProfileFixture | null
  isLoading: boolean
  isError: boolean
}>(() => ({
  data: null,
  isLoading: false,
  isError: false
}))

vi.mock('@/features/users.features', () => ({
  useGetCurrentUser: () => profile
}))

const locationPrompt = vi.hoisted(() => ({
  show: true,
  request: vi.fn()
}))

vi.mock('@/hooks/useLocationPrompt', () => ({
  default: () => locationPrompt
}))

vi.mock('@/features/suppliers.features', () => ({
  useGetSuppliers: () => ({ data: [] })
}))

vi.mock('@/features/dailyInformation.features', () => ({
  useGetDailyInformation: () => ({
    data: { date: '2026-10-23' },
    isLoading: false
  })
}))

vi.mock('@/features/attendance.features', () => ({
  useMyAttendance: () => ({
    data: { pages: [{ open: null, workDay: true, records: [] }] },
    isError: false
  }),
  useCheckIn: () => ({ mutate: vi.fn(), isPending: false }),
  useCheckOut: () => ({ mutate: vi.fn(), isPending: false }),
  useAttendanceDay: () => ({ data: null, isLoading: false, isError: false })
}))

const openProfile = async () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  render(
    <TooltipProvider>
      <AccountProfile />
    </TooltipProvider>
  )
  await user.click(screen.getByRole('button', { name: 'Mi información' }))
  return user
}

describe('Mi información', () => {
  it('shows the released payment in the avatar profile', async () => {
    profile.data = { username: 'ana', isAdmin: true, payment: { amount: 325, date: '2026-12-03', isToday: true } }
    await openProfile()
    expect(screen.getByRole('heading', { name: 'Tu pago de hoy' })).toBeInTheDocument()
    expect(screen.getByText(/\$325\.00/)).toBeInTheDocument()
    expect(screen.getByText('Fecha de pago: 03/12/2026')).toBeInTheDocument()
  })

  it('does not show a payment section before release', async () => {
    profile.data = { username: 'ana', isAdmin: true, payment: null }
    await openProfile()
    expect(screen.queryByRole('heading', { name: 'Tu pago de hoy' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Último pago' })).not.toBeInTheDocument()
    expect(screen.queryByText('Mis pagos')).toBeNull()
  })
  afterEach(() => {
    cleanup()
    profile.data = null
    profile.isLoading = false
    profile.isError = false
    localStorage.removeItem('jm-theme')
    document.documentElement.classList.add('dark')
    locationPrompt.show = true
    locationPrompt.request.mockClear()
  })

  it('muestra la información y el horario de un usuario', async () => {
    profile.data = {
      username: 'cajero',
      fullName: 'Ana Ruiz',
      email: 'ana@jm.test',
      isAdmin: false,
      haveSchedule: true,
      salary: 2100
    }
    await openProfile()

    expect(screen.getByText('cajero')).toBeTruthy()
    expect(screen.getByText('Ana Ruiz')).toBeTruthy()
    expect(screen.getAllByText('Usuario').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Salario semanal (MXN)')).toBeTruthy()
    expect(screen.getByText('Mis pagos')).toBeInTheDocument()
    expect(screen.getByText('$2100.00')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Horario' })).toBeTruthy()
    expect(screen.getAllByText('No trabaja').length).toBe(7)
    expect(screen.queryByRole('button', { name: 'Checador' })).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Registrar entrada' })
    ).toBeNull()
  })

  it('el administrador con horario puede checar desde el avatar', async () => {
    profile.data = {
      username: 'admin',
      email: 'admin@jm.test',
      isAdmin: true,
      haveSchedule: true,
      schedule: {
        monday: { enabled: true, start: '09:00', end: '18:00' }
      }
    }
    await openProfile()

    expect(screen.getByText('Administrador')).toBeTruthy()
    expect(
      await screen.findByRole('button', { name: 'Registrar entrada' })
    ).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Horario' })).toBeTruthy()
  })

  it('el supervisor registra su entrada desde el avatar', async () => {
    profile.data = {
      username: 'turno',
      email: 'turno@jm.test',
      isAdmin: false,
      haveSchedule: true,
      schedule: {
        monday: { enabled: true, start: '07:00', end: '15:00' }
      }
    }
    await openProfile()

    expect(screen.getAllByText('Usuario').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('heading', { name: 'Horario' })).toBeTruthy()
    expect(
      await screen.findByRole('button', { name: 'Registrar entrada' })
    ).toBeTruthy()
  })

  it('oculta el horario de un administrador que no lo tiene', async () => {
    profile.data = {
      username: 'admin',
      email: 'admin@jm.test',
      isAdmin: true,
      haveSchedule: false
    }
    await openProfile()

    expect(screen.getByText('Administrador')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Horario' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Checador' })).toBeNull()
  })

  it('cambia al tema claro y lo recuerda', async () => {
    profile.data = {
      username: 'admin',
      email: 'admin@jm.test',
      isAdmin: true,
      haveSchedule: false
    }
    const user = await openProfile()

    await user.click(screen.getByRole('button', { name: 'Claro' }))

    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('jm-theme')).toBe('light')
  })

  it('el usuario activa notificaciones y ubicación desde el avatar', async () => {
    profile.data = {
      username: 'cajero',
      fullName: 'Ana Ruiz',
      email: 'ana@jm.test',
      isAdmin: false
    }
    locationPrompt.show = true
    const requestNotifications = vi.fn()
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(
      <TooltipProvider>
        <AccountProfile
          notifications={{ show: true, request: requestNotifications }}
        />
      </TooltipProvider>
    )
    await user.click(screen.getByRole('button', { name: 'Mi información' }))
    await user.click(
      screen.getByRole('button', { name: 'Activar notificaciones' })
    )
    await user.click(screen.getByRole('button', { name: 'Permitir ubicación' }))

    expect(requestNotifications).toHaveBeenCalledOnce()
    expect(locationPrompt.request).toHaveBeenCalledOnce()
  })

})
