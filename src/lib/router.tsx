import NextLink from 'next/link'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react'
import type { MouseEvent } from 'react'
import { prefetchRoute } from '@/auth/appRoutes'

const fallbackRouter = () => ({
  pathname: typeof window === 'undefined' ? '/' : window.location.pathname,
  asPath:
    typeof window === 'undefined'
      ? '/'
      : window.location.pathname + window.location.search,
  push: (destination: string) => {
    if (typeof window === 'undefined') return Promise.resolve(true)
    window.history.pushState({}, '', destination)
    window.dispatchEvent(new PopStateEvent('popstate'))
    return Promise.resolve(true)
  },
  replace: (destination: string) => {
    if (typeof window === 'undefined') return Promise.resolve(true)
    window.history.replaceState({}, '', destination)
    window.dispatchEvent(new PopStateEvent('popstate'))
    return Promise.resolve(true)
  }
})

const useSafeRouter = () => {
  try {
    return useRouter()
  } catch {
    return fallbackRouter()
  }
}

const pathMatches = (pathname: string, target: string, end = false) =>
  end ? pathname === target : pathname === target || pathname.startsWith(`${target}/`)

const isPwaMode = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.(
    '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)'
  ).matches ||
    // iOS Safari exposes the standalone state outside matchMedia.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true)

const pwaDestination = (destination: string) => {
  if (!isPwaMode() || !destination.startsWith('/')) return destination
  const url = new URL(destination, window.location.origin)
  if (!url.searchParams.has('source')) url.searchParams.set('source', 'pwa')
  return `${url.pathname}${url.search}${url.hash}`
}

interface LinkProps extends Omit<ComponentProps<typeof NextLink>, 'href' | 'onClick'> {
  to?: string
  href?: string
  prefetch?: boolean
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}

export const Link = ({
  to,
  href,
  prefetch = false,
  onClick,
  ...props
}: LinkProps) => {
  const router = useSafeRouter()
  const [standalonePwa, setStandalonePwa] = useState(false)
  const destination = href || to || '/'
  const linkDestination = standalonePwa
    ? pwaDestination(destination)
    : destination

  useEffect(() => {
    setStandalonePwa(isPwaMode())
  }, [])

  const prefetchDestination = () => {
    if (!destination.startsWith('/')) return
    const pathname = new URL(destination, window.location.origin).pathname
    prefetchRoute(pathname)
  }

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (
      event.defaultPrevented ||
      !isPwaMode() ||
      !destination.startsWith('/') ||
      props.target
    ) {
      return
    }

    const nextDestination = pwaDestination(destination)
    if (nextDestination === destination) return
    event.preventDefault()
    void router.push(nextDestination)
  }

  return (
    <NextLink
      href={linkDestination}
      prefetch={prefetch}
      {...props}
      onClick={handleClick}
      onMouseEnter={(event) => {
        props.onMouseEnter?.(event)
        prefetchDestination()
      }}
      onFocus={(event) => {
        props.onFocus?.(event)
        prefetchDestination()
      }}
      onTouchStart={(event) => {
        props.onTouchStart?.(event)
        prefetchDestination()
      }}
    />
  )
}

interface NavLinkProps extends Omit<LinkProps, 'className' | 'children'> {
  to: string
  end?: boolean
  className?: string | ((state: { isActive: boolean }) => string)
  children?: ReactNode | ((state: { isActive: boolean }) => ReactNode)
}

export const NavLink = ({ to, end, className, children, ...props }: NavLinkProps) => {
  const router = useSafeRouter()
  const isActive = pathMatches(router.pathname, to, end)
  const resolvedClassName =
    typeof className === 'function' ? className({ isActive }) : className
  const content =
    typeof children === 'function' ? children({ isActive }) : children

  return (
    <Link
      to={to}
      className={resolvedClassName}
      aria-current={isActive ? 'page' : undefined}
      {...props}
    >
      {content}
    </Link>
  )
}

export const useLocation = () => {
  const router = useSafeRouter()
  return useMemo(
    () => ({
      pathname: router.pathname,
      search: router.asPath?.split('?')[1] ? `?${router.asPath.split('?')[1]}` : ''
    }),
    [router.pathname, router.asPath]
  )
}

export const useNavigate = () => {
  const router = useSafeRouter()
  return useCallback((to: string, options: { replace?: boolean } = {}) => {
    const destination = to === '..' || to === '../home' ? '/home' : to
    return options.replace ? router.replace(destination) : router.push(destination)
  }, [router])
}

export const Navigate = ({ to, replace = false }: { to: string; replace?: boolean }) => {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const destination = to === '..' || to === '../home' ? '/home' : to
    if (pathname === destination) return
    navigate(to, { replace })
  }, [navigate, pathname, replace, to])
  return null
}

export const useSearchParams = (): [URLSearchParams, (next: URLSearchParams | ((current: URLSearchParams) => URLSearchParams), options?: { replace?: boolean }) => void] => {
  const router = useSafeRouter()
  const params = useMemo(
    () => new URLSearchParams(router.asPath?.split('?')[1] || ''),
    [router.asPath]
  )
  const setSearchParams = useCallback(
    (next: URLSearchParams | ((current: URLSearchParams) => URLSearchParams), options: { replace?: boolean } = {}) => {
      const current = new URLSearchParams(router.asPath?.split('?')[1] || '')
      const resolved = typeof next === 'function' ? next(current) : next
      const query = resolved.toString()
      const destination = `${router.pathname}${query ? `?${query}` : ''}`
      const method = options.replace ? router.replace : router.push
      method(destination, undefined, { shallow: true })
    },
    [router]
  )
  return [params, setSearchParams]
}
