import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const prefetchRoute = vi.hoisted(() => vi.fn())

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}))

vi.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/',
    asPath: '/',
    push: vi.fn(),
    replace: vi.fn()
  })
}))

vi.mock('@/auth/appRoutes', () => ({ prefetchRoute }))

import { Link } from './router'

describe('Link', () => {
  beforeEach(() => vi.clearAllMocks())

  it('preloads the matching lazy page on pointer hover and keyboard focus', () => {
    render(<Link to="/home?source=pwa">Inicio</Link>)
    const link = screen.getByRole('link', { name: 'Inicio' })

    fireEvent.mouseEnter(link)
    fireEvent.focus(link)

    expect(prefetchRoute).toHaveBeenNthCalledWith(1, '/home')
    expect(prefetchRoute).toHaveBeenNthCalledWith(2, '/home')
  })
})
