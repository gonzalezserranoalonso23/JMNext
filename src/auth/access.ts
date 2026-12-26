export interface RouteRule {
  path: string
  adminOnly?: boolean
}

export const hasFullAccess = (isAdmin: unknown) => isAdmin === true

export const sessionRole = (storeIsAdmin: unknown, me: { isAdmin?: unknown } | null | undefined) =>
  typeof me?.isAdmin === 'boolean' ? me.isAdmin : Boolean(storeIsAdmin)

export const routeRules: RouteRule[] = [
  { path: '/hour-types', adminOnly: true },
  { path: '/payment-history', adminOnly: true },
  { path: '/home' },
  { path: '/products' },
  { path: '/suppliers' },
  { path: '/cash' },
  { path: '/recordMovement' },
  { path: '/reportRecordMovement', adminOnly: true },
  { path: '/cashVault', adminOnly: true },
  { path: '/reports', adminOnly: true },
  { path: '/chat-history', adminOnly: true },
  { path: '/attendance', adminOnly: true },
  { path: '/daily-information', adminOnly: true },
  { path: '/todolist' },
  { path: '/users', adminOnly: true },
  { path: '/chat' }
]

export const matchRoute = (pathname: string) =>
  routeRules.find((rule) => rule.path === pathname)

export const canVisit = (isAdmin: unknown, pathname: string) => {
  const rule = matchRoute(pathname)
  if (typeof isAdmin !== 'boolean' || !rule) return false
  return !rule.adminOnly || hasFullAccess(isAdmin)
}
