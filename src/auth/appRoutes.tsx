import { lazy, type ComponentType } from 'react'
import { routeRules } from '@/auth/access'

type RouteLoader = () => Promise<{ default: ComponentType<Record<string, never>> }>

const loaders: Record<string, RouteLoader> = {
  '/hour-types': () => import('@/pages/payroll/PayrollCatalog'),
  '/payment-history': () => import('@/pages/payroll/PaymentHistory'),
  '/home': () => import('@/pages/home/Home'),
  '/products': () => import('@/pages/products/Products'),
  '/suppliers': () => import('@/pages/suppliers/Suppliers'),
  '/cash': () => import('@/pages/cash/Cash'),
  '/reportRecordMovement': () => import('@/pages/record-movements/RecordMovements'),
  '/cashVault': () => import('@/pages/cash-vault/CashVault'),
  '/recordMovement': () => import('@/pages/record-movement/RecordMovement'),
  '/reports': () => import('@/pages/reports/Reports'),
  '/chat-history': () => import('@/pages/reports/ChatHistory'),
  '/attendance': () => import('@/pages/attendance/Attendance'),
  '/daily-information': () =>
    import('@/pages/daily-information/DailyInformation'),
  '/todolist': () => import('@/pages/todolist/ToDoList'),
  '/users': () => import('@/pages/users/Users'),
  '/chat': () => import('@/pages/chat/Chat')
}

const pages = Object.fromEntries(
  Object.entries(loaders).map(([path, load]) => [path, lazy(load)])
)

// The module stays in memory. The screen is ready when the link is pressed.
export const prefetchRoute = (path: string) => {
  if (process.env.NODE_ENV === 'test') return
  loaders[path]?.().catch(() => {})
}

export const appRoutes = routeRules.map((rule) => ({
  ...rule,
  Component: pages[rule.path]
}))
