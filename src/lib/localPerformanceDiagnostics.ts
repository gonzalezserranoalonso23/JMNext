const roundMilliseconds = (value: number) => Math.round(value * 10) / 10

export const sanitizePerformancePath = (resourceName: string, origin: string) => {
  const { pathname } = new URL(resourceName, origin)
  return pathname
    .split('/')
    .map((segment) =>
      /^[a-f\d]{24}$/i.test(segment) ||
      /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(
        segment
      ) ||
      /^\d+$/.test(segment)
        ? ':id'
        : segment
    )
    .join('/')
}

const reportNavigation = () => {
  const navigation = performance.getEntriesByType(
    'navigation'
  )[0] as PerformanceNavigationTiming | undefined
  if (!navigation) return

  console.info('[JM rendimiento] navegación', {
    path: window.location.pathname,
    ttfbMs: roundMilliseconds(
      navigation.responseStart - navigation.requestStart
    ),
    domReadyMs: roundMilliseconds(navigation.domContentLoadedEventEnd),
    loadMs: navigation.loadEventEnd
      ? roundMilliseconds(navigation.loadEventEnd)
      : null,
    transferKb: navigation.transferSize
      ? Math.round(navigation.transferSize / 102.4) / 10
      : null
  })
}

const reportResource = (entry: PerformanceResourceTiming) => {
  const path = sanitizePerformancePath(entry.name, window.location.origin)
  const isApi = path.startsWith('/api/')
  if (!isApi && entry.duration < 200) return

  console.info('[JM rendimiento] recurso', {
    type: isApi ? 'API' : entry.initiatorType,
    path,
    durationMs: roundMilliseconds(entry.duration),
    waitingMs: roundMilliseconds(
      Math.max(0, entry.responseStart - entry.requestStart)
    ),
    transferKb: entry.transferSize
      ? Math.round(entry.transferSize / 102.4) / 10
      : null
  })
}

const reportRoute = (url: string, duration: number) => {
  console.info('[JM rendimiento] navegación interna', {
    path: sanitizePerformancePath(url, window.location.origin),
    durationMs: roundMilliseconds(duration)
  })
}

type RouteEvent = 'routeChangeStart' | 'routeChangeComplete' | 'routeChangeError'
interface RouterEvents { on: (event: RouteEvent, handler: (...args: unknown[]) => void) => void; off: (event: RouteEvent, handler: (...args: unknown[]) => void) => void }
export const startLocalPerformanceDiagnostics = (routerEvents: unknown) => {
  const events = routerEvents as RouterEvents
  if (typeof window === 'undefined') return () => {}
  if (new URLSearchParams(window.location.search).get('jmPerf') !== '1') {
    return () => {}
  }

  reportNavigation()
  performance.getEntriesByType('resource').forEach((entry) => {
    reportResource(entry as PerformanceResourceTiming)
  })

  const observer =
    typeof PerformanceObserver === 'undefined'
      ? null
      : new PerformanceObserver((list) => {
          list
            .getEntries()
            .forEach((entry) =>
              reportResource(entry as PerformanceResourceTiming)
            )
        })
  observer?.observe({ entryTypes: ['resource'] })

  let routeStartedAt: number | null = null
  const onRouteStart = () => {
    routeStartedAt = performance.now()
  }
  const onRouteComplete = (url: unknown) => {
    if (routeStartedAt === null) return
    reportRoute(String(url), performance.now() - routeStartedAt)
    routeStartedAt = null
  }
  const onRouteError = () => {
    routeStartedAt = null
  }

  events.on('routeChangeStart', onRouteStart)
  events.on('routeChangeComplete', onRouteComplete)
  events.on('routeChangeError', onRouteError)

  return () => {
    observer?.disconnect()
    events.off('routeChangeStart', onRouteStart)
    events.off('routeChangeComplete', onRouteComplete)
    events.off('routeChangeError', onRouteError)
  }
}
