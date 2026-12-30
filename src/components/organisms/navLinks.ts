import { canVisit, hasFullAccess } from '@/auth/access'
import {
  Banknote,
  CalendarDays,
  ChartColumn,
  Clock3,
  House,
  ListTodo,
  Package,
  PackageSearch,
  Tags,
  Truck,
  UsersRound,
  MessageCircle,
  ArrowLeftRight,
  Vault,
  type LucideIcon
} from 'lucide-react'

export type NavChild = { to: string; label: string; end?: boolean }
export type NavLinkItem = {
  to?: string
  label: string
  end?: boolean
  badge?: boolean
  icon?: LucideIcon
  children?: NavChild[]
}

export const NAV_ICONS: Record<string, LucideIcon> = {
  '/payment-history': Banknote,
  '/attendance': Clock3,
  '/products': Package,
  '/suppliers': Truck,
  '/daily-information': CalendarDays,
  '/home': House,
  '/reports': ChartColumn,
  '/low-stock': PackageSearch,
  '/catalogs': Tags,
  '/cash': Banknote,
  '/recordMovement': ArrowLeftRight,
  '/reportRecordMovement': ArrowLeftRight,
  '/cashVault': Vault,
  '/todolist': ListTodo,
  '/users': UsersRound,
  '/chat': MessageCircle,
  '/chat-history': MessageCircle
}

const STAFF_LINKS: NavLinkItem[] = [
  { to: '/home', label: 'Inicio', end: true },
  { to: '/recordMovement', label: 'Movimientos' },
  { to: '/todolist', label: 'Pendientes', badge: true },
  { to: '/products', label: 'Productos' },
  { to: '/suppliers', label: 'Proveedores' },
  { to: '/cash', label: 'Caja' },
  { to: '/chat', label: 'Chat' }
]

const LIMITED_LINKS: NavLinkItem[] = STAFF_LINKS

const LIMITED_PRIMARY = ['/home', '/recordMovement', '/todolist', '/suppliers']

const ADMIN_LINKS: NavLinkItem[] = [
  { to: '/home', label: 'Inicio', end: true },
  { to: '/recordMovement', label: 'Movimientos' },
  { to: '/todolist', label: 'Pendientes', badge: true },
  { to: '/daily-information', label: 'Información' },
  { to: '/products', label: 'Productos' },
  { to: '/suppliers', label: 'Proveedores' },
  { to: '/cash', label: 'Caja' },
  { to: '/chat', label: 'Chat' },
  {
    label: 'Reportes',
    icon: NAV_ICONS['/reports'],
    children: [
      { to: '/users', label: 'Usuarios' },
      { to: '/reports', label: 'Ventas' },
      { to: '/reportRecordMovement', label: 'Movimientos' },
      { to: '/cashVault', label: 'Caja Fuerte' },
      { to: '/chat-history', label: 'Historial de chats' },
      { to: '/attendance', label: 'Asistencias' },
      { to: '/payment-history', label: 'Historial de pagos' }
    ]
  }
]

const allowLink = (link: NavLinkItem, isAdmin: boolean): NavLinkItem | null => {
  if (link.children) {
    const children = link.children.filter((child) =>
      canVisit(isAdmin, child.to)
    )
    if (!children.length) return null
    return { ...link, children }
  }
  if (!link.to || canVisit(isAdmin, link.to)) return link
  return null
}

export const getNavLinks = (isAdmin = false, haveSchedule = false): NavLinkItem[] => {
  const links = hasFullAccess(isAdmin)
    ? ADMIN_LINKS.map((link) => allowLink(link, isAdmin)).filter((link): link is NavLinkItem => Boolean(link))
    : LIMITED_LINKS

  if (!hasFullAccess(isAdmin) && !haveSchedule) {
    return links.filter((link) => link.to !== '/attendance')
  }
  return links
}

const wideNav = (isAdmin: boolean) => hasFullAccess(isAdmin)

export const desktopLinkAlignment = (isAdmin = false) => {
  if (wideNav(isAdmin)) return 'justify-evenly'
  return 'justify-end'
}

export const PRIMARY_TABS = [
  '/home',
  '/recordMovement',
  '/todolist'
]

export const splitMobileTabs = (links: NavLinkItem[], isAdmin = false): { primary: NavLinkItem[]; moreLinks: NavLinkItem[] } => {
  if (!wideNav(isAdmin)) {
    return {
      primary: links.filter((link) => link.to !== undefined && LIMITED_PRIMARY.includes(link.to)),
      moreLinks: links.filter(
        (link) => link.to && !LIMITED_PRIMARY.includes(link.to)
      )
    }
  }
  return {
    primary: links.filter((link) => link.to && PRIMARY_TABS.includes(link.to)),
    moreLinks: links.filter(
      (link) => !link.to || !PRIMARY_TABS.includes(link.to)
    )
  }
}

const TAB_COLUMNS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6'
}

export const tabGridClass = (primaryCount: number, hasMore: boolean): string => {
  const columnCount = primaryCount + (hasMore ? 1 : 0)
  return TAB_COLUMNS[columnCount] || TAB_COLUMNS[3]
}

export const isNavPathActive = (pathname: string, to: string | undefined, end?: boolean): boolean => {
  if (!to) return false
  if (end) return pathname === to
  return pathname === to || pathname.startsWith(`${to}/`)
}
