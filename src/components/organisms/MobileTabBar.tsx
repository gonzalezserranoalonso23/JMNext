import { useEffect, useId, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { NavLink, useLocation } from '@/lib/router'
import { ChevronDown, Ellipsis } from 'lucide-react'
import { Badge } from '@/components/atoms/badge'
import { Button } from '@/components/atoms/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from '@/components/atoms/dialog'
import { cn } from '@/lib/utils'
import {
  isNavPathActive,
  NAV_ICONS,
  tabGridClass,
  type NavLinkItem
} from '@/components/organisms/navLinks'

const tabClass = (isActive: boolean) => {
  let tone = 'text-muted-foreground'
  if (isActive) {
    tone =
      'rounded-lg bg-[#fff2f3] font-semibold text-accent-foreground dark:bg-transparent'
  }
  return cn(
    'relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
    tone
  )
}

const sheetLinkClass = (isActive: boolean) => {
  let tone =
    'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
  if (isActive) tone = 'bg-accent text-accent-foreground'
  return cn(
    'flex min-h-11 min-w-0 items-center gap-3 rounded-lg px-3 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
    tone
  )
}

const sheetRowClass = (isActive: boolean) => {
  let tone =
    'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
  if (isActive) tone = 'bg-accent text-accent-foreground'
  return cn(
    'flex min-h-12 items-center justify-between gap-3 rounded-lg px-3 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
    tone
  )
}

const sheetIconClass = (isActive: boolean) =>
  cn(
    'flex size-8 shrink-0 items-center justify-center rounded-lg',
    isActive
      ? 'bg-[#ffe2e4] text-accent-foreground ring-1 ring-inset ring-primary/30 dark:bg-accent dark:text-accent-foreground dark:ring-0'
      : 'text-muted-foreground'
  )

const toggleGroup = (current: string | null, label: string): string | null => {
  if (current === label) return null
  return label
}

type MoreLinkProps = {
  link: NavLinkItem
  openGroup: string | null
  setOpenGroup: Dispatch<SetStateAction<string | null>>
  pendingCount: number
  onNavigate: () => void
}

const MoreLink = ({
  link,
  openGroup,
  setOpenGroup,
  pendingCount,
  onNavigate
}: MoreLinkProps) => {
  const groupId = useId()
  const groupRef = useRef<HTMLDivElement>(null)
  const groupOpen = openGroup === link.label
  useEffect(() => {
    if (groupOpen) groupRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [groupOpen])
  if (link.children) {
    const Icon = link.icon
    const groupTone = groupOpen
      ? 'bg-accent text-accent-foreground'
      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
    return (
      <div>
        <button
          type="button"
          className={cn(
            'flex min-h-12 w-full min-w-0 items-center justify-between gap-3 rounded-lg px-3 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            groupTone
          )}
          aria-expanded={groupOpen}
          aria-controls={groupId}
          onClick={() =>
            setOpenGroup((current) => toggleGroup(current, link.label))
          }
        >
          <span className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className={sheetIconClass(groupOpen)}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <span className="truncate">{link.label}</span>
          </span>
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 transition-transform',
              groupOpen && 'rotate-180 text-accent-foreground'
            )}
            aria-hidden="true"
          />
        </button>
        {groupOpen && (
          <div ref={groupRef} id={groupId} className="grid scroll-mb-4 gap-1 pb-1 pl-3">
            {link.children.map(({ to, label, end }) => {
              const Icon = NAV_ICONS[to]!
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) => sheetLinkClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <span className={sheetIconClass(isActive)}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="truncate">{label}</span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  if (!link.to) return null
  const Icon = NAV_ICONS[link.to]!
  return (
    <NavLink
      to={link.to}
      end={link.end}
      onClick={onNavigate}
      className={({ isActive }) => sheetRowClass(isActive)}
    >
      {({ isActive }) => (
        <>
          <span className="flex min-w-0 items-center gap-3">
            <span className={sheetIconClass(isActive)}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="truncate">{link.label}</span>
          </span>
          {link.badge && pendingCount > 0 && (
            <Badge variant="secondary">{pendingCount}</Badge>
          )}
        </>
      )}
    </NavLink>
  )
}

type MobileTabBarProps = {
  links: NavLinkItem[]
  primary: NavLinkItem[]
  pendingCount: number
  showNotifications: boolean
  requestPermission: () => void
  onLogout: () => void
}

const MobileTabBar = ({
  links,
  primary,
  pendingCount,
  showNotifications,
  requestPermission,
  onLogout
}: MobileTabBarProps) => {
  const [moreOpen, setMoreOpen] = useState(false)
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const { pathname } = useLocation()
  const onPrimaryTab = primary.some((link) =>
    isNavPathActive(pathname, link.to, link.end)
  )
  const moreActive = !onPrimaryTab
  let moreTone = 'text-muted-foreground'
  if (moreOpen || moreActive) {
    moreTone =
      'rounded-lg bg-[#fff2f3] font-semibold text-accent-foreground dark:bg-transparent'
  }

  const changeMoreOpen = (open: boolean) => {
    if (open) {
      const current = links.find((link) =>
        link.children?.some((child) =>
          isNavPathActive(pathname, child.to, child.end)
        )
      )
      setOpenGroup(current?.label ?? null)
    }
    setMoreOpen(open)
  }

  return (
    <>
      <Dialog open={moreOpen} onOpenChange={changeMoreOpen}>
        <DialogContent
          id="mobile-more-dialog"
          closeClassName="bg-transparent text-accent-foreground hover:bg-transparent focus-visible:bg-transparent"
          className="top-0 translate-y-0 max-h-dvh rounded-t-none rounded-b-2xl max-sm:h-auto! max-sm:max-h-dvh! max-sm:rounded-b-2xl"
        >
          <DialogTitle className="flex min-h-14 shrink-0 items-center border-b px-5 pr-16 text-base font-semibold">
            Más opciones
          </DialogTitle>
          <DialogDescription className="sr-only">
            Enlaces de navegación y acciones de la aplicación.
          </DialogDescription>
          <DialogBody className="pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] max-sm:pt-2 max-sm:pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
            <nav
              aria-label="Más opciones de navegación"
              className="grid min-w-0 gap-1"
            >
              {links.map((link) => (
                <MoreLink
                  key={link.to || link.label}
                  link={link}
                  openGroup={openGroup}
                  setOpenGroup={setOpenGroup}
                  pendingCount={pendingCount}
                  onNavigate={() => setMoreOpen(false)}
                />
              ))}
            </nav>
            <div
              className={cn(
                'mt-3 grid gap-2',
                showNotifications ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
              )}
            >
              {showNotifications && (
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full"
                  onClick={() => {
                    requestPermission()
                    setMoreOpen(false)
                  }}
                >
                  Activar notificaciones
                </Button>
              )}
              <Button
                type="button"
                variant="destructive"
                className="h-10 w-full"
                onClick={() => {
                  setMoreOpen(false)
                  onLogout()
                }}
              >
                Cerrar sesión
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
        <nav
          aria-label="Navegación inferior"
          className="app-tab-bar fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] backdrop-blur-md xl:hidden"
        >
          <div
            className={cn(
              'mx-auto grid h-[3.25rem] w-full px-1 sm:max-w-2xl sm:px-2 max-[337px]:h-auto max-[337px]:min-h-[6rem]',
              tabGridClass(primary.length, true)
            )}
          >
            {primary.map(({ to, label, end, badge }) => {
              const Icon = (to && NAV_ICONS[to]) || NAV_ICONS['/home']
              const active = isNavPathActive(pathname, to, end)
              const countLabel = badge ? Math.min(99, pendingCount) : 0
              return (
                <NavLink
                  key={to}
                  to={to || '/home'}
                  end={end}
                  onClick={() => setMoreOpen(false)}
                  className={tabClass(active)}
                >
                  <span
                    className={cn(
                      'relative flex h-7 w-7 items-center justify-center rounded-lg',
                      active &&
                        'bg-[#ffe2e4] text-accent-foreground ring-1 ring-inset ring-primary/30 dark:bg-accent dark:text-accent-foreground dark:ring-0'
                    )}
                  >
                    <Icon className="h-[1.375rem] w-[1.375rem]" aria-hidden="true" />
                    {countLabel > 0 && (
                      <span className="absolute -right-2 -top-1.5 z-10 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] leading-4 text-white">
                        {countLabel}
                      </span>
                    )}
                  </span>
                  <span className="w-full break-words hyphens-auto text-balance text-center">
                    {label}
                  </span>
                </NavLink>
              )
            })}
            <DialogTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex min-h-11 flex-col items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  moreTone
                )}
                aria-controls="mobile-more-dialog"
              >
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-lg',
                    (moreOpen || moreActive) &&
                      'bg-[#ffe2e4] text-accent-foreground ring-1 ring-inset ring-primary/30 dark:bg-accent dark:text-accent-foreground dark:ring-0'
                  )}
                >
                  <Ellipsis className="h-[1.375rem] w-[1.375rem]" aria-hidden="true" />
                </span>
                Más
              </button>
            </DialogTrigger>
          </div>
        </nav>
      </Dialog>
    </>
  )
}

export default MobileTabBar
