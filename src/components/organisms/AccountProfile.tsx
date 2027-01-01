import { lazy, Suspense, useState, type ReactNode } from 'react'
import { CircleUser, RefreshCw } from 'lucide-react'
import { Button } from '@/components/atoms/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/atoms/dialog'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/atoms/tooltip'
import MyPayments from './MyPayments'
import { useGetCurrentUser } from '@/features/users.features'
import useLocationPrompt from '@/hooks/useLocationPrompt'
import ScheduleDays from '@/pages/users/components/ScheduleDays'
import { hasSchedule } from '@/pages/users/schedule'
import { formatMoney } from '@/utils/commonFunctions'
import { getTheme, setTheme } from '@/ui/theme'
import type { UserRecord } from '@/services/users.services'

const AttendancePunch = lazy(() =>
  import('@/pages/attendance/Attendance').then((module) => ({
    default: module.AttendancePunch
  }))
)

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="min-w-0 break-words text-right font-medium">{children}</dd>
  </div>
)

const accountType = (user?: UserRecord) => (user?.isAdmin ? 'Administrador' : 'Usuario')

const showsPunch = (user?: UserRecord) => user?.isAdmin !== true || hasSchedule(user)

const showsSchedule = (user?: UserRecord) => {
  return hasSchedule(user)
}

const themeVariant = (theme: string, name: string) => {
  if (theme === name) return 'default'
  return 'outline'
}

interface PermissionPromptsProps { notifications: { show?: boolean; request: () => void }; location: { show: boolean; request: () => void } }
const PermissionPrompts = ({ notifications, location }: PermissionPromptsProps) => {
  const handleNotifications = () => notifications.request()
  const handleLocation = () => location.request()
  if (!notifications?.show && !location.show) return null
  return (
    <section aria-labelledby="account-permissions">
      <h2 id="account-permissions" className="text-sm font-semibold">
        Permisos
      </h2>
      <div className="mt-2 flex flex-col gap-2">
        {notifications?.show && (
          <Button type="button" variant="outline" onClick={handleNotifications}>
            Activar notificaciones
          </Button>
        )}
        {location.show && (
          <Button type="button" variant="outline" onClick={handleLocation}>
            Permitir ubicación
          </Button>
        )}
      </div>
    </section>
  )
}

interface AccountProfileProps { notifications?: PermissionPromptsProps['notifications'] | null; updateAvailable?: boolean; onUpdate?: () => void }
const AccountProfile = ({
  notifications = null,
  updateAvailable = false,
  onUpdate = () => undefined
}: AccountProfileProps) => {
  const [open, setOpen] = useState(false)
  const [theme, setThemeState] = useState(getTheme)
  const { data: user, isLoading, isError } = useGetCurrentUser(open)
  const location = useLocationPrompt()
  const showSchedule = showsSchedule(user)
  const showPunch = showsPunch(user)

  const chooseTheme = (next: string) => {
    setThemeState(setTheme(next))
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 shrink-0"
              aria-label="Mi información"
            >
              <CircleUser className="h-5 w-5" aria-hidden="true" />
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent>Mi información</TooltipContent>
      </Tooltip>
      <DialogContent trackChanges={false}>
        <DialogHeader>
          <DialogTitle>Mi información</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {notifications && (
            <PermissionPrompts
              notifications={notifications}
              location={location}
            />
          )}
          {updateAvailable && (
            <section aria-labelledby="account-update">
              <h2 id="account-update" className="text-sm font-semibold">
                Actualización disponible
              </h2>
              <div className="mt-2">
                <Button type="button" onClick={onUpdate}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Actualizar aplicación
                </Button>
              </div>
            </section>
          )}
          {isLoading && (
            <p className="text-sm text-muted-foreground">Cargando...</p>
          )}
          {isError && (
            <p className="text-sm text-destructive">
              No se pudo cargar tu información
            </p>
          )}
          {user && (
            <div className="flex flex-col gap-4">
              {showPunch && (
                <Suspense fallback={null}>
                  <AttendancePunch />
                </Suspense>
              )}
              <dl className="divide-y">
                <Field label="Usuario">{user.username}</Field>
                <Field label="Nombre">{user.fullName || '—'}</Field>
                <Field label="Tipo de cuenta">{accountType(user)}</Field>
                {user.salary != null && (
                  <Field label="Salario semanal (MXN)">
                    {formatMoney(user.salary)}
                  </Field>
                )}
              </dl>
              {!isError && user.payment && (
                <section aria-labelledby="account-payment" className="min-w-0 rounded-xl border bg-muted/50 p-4">
                  <h2 id="account-payment" className="text-sm font-semibold">
                    {user.payment.isToday ? 'Tu pago de hoy' : 'Último pago'}
                  </h2>
                  <p className="mt-2 break-all text-2xl font-bold tabular-nums">
                    {formatMoney(user.payment.amount)} <span className="text-sm font-normal">MXN</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Fecha de pago: {user.payment.date.split('-').reverse().join('/')}
                  </p>
                </section>
              )}
              {!isError && (user.salary ?? 0) > 0 && (
                <MyPayments key={user._id} userId={user._id} />
              )}
              {showSchedule && (
                <section aria-labelledby="account-schedule">
                  <h2 id="account-schedule" className="text-sm font-semibold">
                    Horario
                  </h2>
                  <ScheduleDays schedule={user.schedule} />
                </section>
              )}
            </div>
          )}
          <div className="flex items-center justify-between gap-4 border-t pt-4">
            <span className="text-sm text-muted-foreground">Tema</span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={themeVariant(theme, 'light')}
                aria-pressed={theme === 'light'}
                onClick={() => chooseTheme('light')}
              >
                Claro
              </Button>
              <Button
                type="button"
                size="sm"
                variant={themeVariant(theme, 'dark')}
                aria-pressed={theme === 'dark'}
                onClick={() => chooseTheme('dark')}
              >
                Oscuro
              </Button>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default AccountProfile
