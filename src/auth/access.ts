export const hasFullAccess = (isAdmin) => isAdmin === true

export const sessionRole = (storeIsAdmin, me) =>
  typeof me?.isAdmin === 'boolean' ? me.isAdmin : Boolean(storeIsAdmin)

export const routeRules = [
  // { path: '/hour-types', adminOnly: true }, // Catálogo pausado.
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

export const matchRoute = (pathname) =>
  routeRules.find((rule) => rule.path === pathname)

export const canVisit = (isAdmin, pathname) => {
  const rule = matchRoute(pathname)
  if (typeof isAdmin !== 'boolean' || !rule) return false
  return !rule.adminOnly || hasFullAccess(isAdmin)
}
