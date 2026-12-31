import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Protected from './Protected'
import { appRoutes } from './appRoutes'
import { routeRules } from './access'

const auth = vi.hoisted(() => ({
  auth: 'token',
  isAdmin: false,
  me: { isAdmin: false } as { isAdmin: boolean } | undefined,
  isLoading: false
}))

vi.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: { auth: string; isAdmin: boolean }) => unknown) =>
    selector({
      auth: auth.auth,
      isAdmin: auth.isAdmin
    })
}))

vi.mock('@/features/users.features', () => ({
  useGetCurrentUser: () => ({
    data: auth.me,
    isLoading: auth.isLoading
  })
}))

vi.mock('@/lib/router', () => ({
  useLocation: () => ({ pathname: '/products', search: '' }),
  Navigate: () => <h1>Login</h1>
}))

const renderAt = (_path: string) => render(<Protected />)

describe('rutas protegidas por usuario', () => {
  afterEach(() => {
    cleanup()
    auth.auth = 'token'
    auth.isAdmin = false
    auth.me = { isAdmin: false }
    auth.isLoading = false
  })

  it('cada ruta de la app declara quién puede entrar', () => {
    expect(appRoutes.map((route) => route.path)).toEqual(
      routeRules.map((rule) => rule.path)
    )
    expect(appRoutes.every((route) => route.Component)).toBe(true)
  })

  it('sin sesión manda al login', () => {
    auth.auth = ''
    auth.isAdmin = false
    auth.me = undefined
    renderAt('/products')
    expect(screen.getByRole('heading', { name: 'Login' })).toBeTruthy()
  })

})
