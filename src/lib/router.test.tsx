import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AnchorHTMLAttributes, ReactNode } from 'react'

const prefetchRoute = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({
  pathname: '/',
  asPath: '/',
  push: vi.fn(),
  replace: vi.fn()
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
    href: string
    children?: ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}))

vi.mock('next/router', () => ({
  useRouter: () => router
}))

vi.mock('@/auth/appRoutes', () => ({ prefetchRoute }))

import { Link } from './router'

describe('Link', () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => vi.clearAllMocks())

  afterEach(() => {
    if (originalMatchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia
      })
    } else {
      Reflect.deleteProperty(window, 'matchMedia')
    }
  })

  it('preloads the matching lazy page on pointer hover and keyboard focus', () => {
    render(<Link to="/home?source=pwa">Inicio</Link>)
    const link = screen.getByRole('link', { name: 'Inicio' })

    fireEvent.mouseEnter(link)
    fireEvent.focus(link)

    expect(prefetchRoute).toHaveBeenNthCalledWith(1, '/home')
    expect(prefetchRoute).toHaveBeenNthCalledWith(2, '/home')
  })

  it('keeps the PWA route URL aligned with Next prefetch and navigation', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: true })
    })
    render(<Link to="/products?jmPerf=1">Productos</Link>)
    const link = screen.getByRole('link', { name: 'Productos' })

    await waitFor(() =>
      expect(link).toHaveAttribute(
        'href',
        '/products?jmPerf=1&source=pwa'
      )
    )
    fireEvent.touchStart(link)
    fireEvent.click(link)

    expect(prefetchRoute).toHaveBeenCalledWith('/products')
    expect(router.push).toHaveBeenCalledWith('/products?jmPerf=1&source=pwa')
  })
})
