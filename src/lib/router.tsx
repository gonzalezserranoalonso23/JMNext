import NextLink from 'next/link'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo } from 'react'

const fallbackRouter = () => ({
  pathname: typeof window === 'undefined' ? '/' : window.location.pathname,
  asPath:
    typeof window === 'undefined'
      ? '/'
      : window.location.pathname + window.location.search,
  push: (destination) => {
    if (typeof window === 'undefined') return Promise.resolve(true)
    window.history.pushState({}, '', destination)
    window.dispatchEvent(new PopStateEvent('popstate'))
    return Promise.resolve(true)
  },
  replace: (destination) => {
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

const pathMatches = (pathname, target, end = false) =>
  end ? pathname === target : pathname === target || pathname.startsWith(`${target}/`)

export const Link = ({ to, href, ...props }: { to?: string; href?: string; [key: string]: any }) => (
  <NextLink href={href || to} {...props} />
)

export const NavLink = ({ to, end, className, children, ...props }) => {
  const router = useSafeRouter()
  const isActive = pathMatches(router.pathname, to, end)
  const resolvedClassName =
    typeof className === 'function' ? className({ isActive }) : className
  const content =
    typeof children === 'function' ? children({ isActive }) : children

  return (
    <Link to={to} className={resolvedClassName} {...props}>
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

export const Navigate = ({ to, replace = false }) => {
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
    (next, options: { replace?: boolean } = {}) => {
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
