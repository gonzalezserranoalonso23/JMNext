import { lazy, Suspense } from 'react'
import { Clock, ListTodo } from 'lucide-react'
import { Link } from '@/lib/router'
import PageShell from '@/components/templates/PageShell'
import { hasFullAccess } from '@/auth/access'
import { useGetCurrentUser } from '@/features/users.features'
import { useGetPendingTasks } from '@/features/tasks.features'
import { Alert } from '@/components/atoms/alert'
import { Button } from '@/components/atoms/button'
import { Card } from '@/components/atoms/card'
import Skeleton from '@/components/atoms/skeleton'
import DashboardError from './components/DashboardError'
import StockDashboard from './components/StockDashboard'
import TodaySuppliers from './components/TodaySuppliers'
import CashBalanceDashboard from './components/CashBalanceDashboard'

const AttendancePunch = lazy(() =>
  import('@/pages/attendance/Attendance').then((module) => ({
    default: module.AttendancePunch
  }))
)

const StaffHome = () => {
  const { total, isLoading, isError } = useGetPendingTasks()

  return (
    <PageShell>
      <div className="mx-auto grid w-full max-w-xl gap-4 md:max-w-5xl md:grid-cols-2">
        <div className="min-w-0"><CashBalanceDashboard /></div>
        <div className="min-w-0"><TodaySuppliers /></div>
        <Card as="section" className="gap-4 p-4 sm:p-6">
          <div>
            <h1 className="flex items-start gap-3 text-lg font-semibold">
              <Clock className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>Registrar entrada</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Registra tu entrada o salida desde tu ubicación de trabajo.
            </p>
          </div>
          <Suspense fallback={<Skeleton className="h-48 w-full" />}>
            <AttendancePunch showTitle={false} />
          </Suspense>
        </Card>
        <Card as="section" className="gap-3 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-start gap-3 text-lg font-semibold">
                <ListTodo className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
                <span>Pendientes</span>
              </h2>
              {!isLoading && !isError && (
                <p className="text-sm text-muted-foreground">
                  {total} por atender
                </p>
              )}
            </div>
            <Button asChild size="sm" variant="outline">
              <Link to="/todolist">Ver pendientes</Link>
            </Button>
          </div>
          {isLoading && <Skeleton className="h-16 w-full" />}
          {isError && (
            <Alert variant="destructive">
              No se pudieron cargar tus pendientes
            </Alert>
          )}
          {!isLoading && !isError && total === 0 && (
            <p className="text-sm text-muted-foreground">
              No tienes pendientes por atender.
            </p>
          )}
        </Card>
      </div>
    </PageShell>
  )
}

const Home = () => {
  const currentUser = useGetCurrentUser()

  if (currentUser.isError && !currentUser.data) {
    return (
      <PageShell>
        <DashboardError
          message="No se pudo cargar tu información."
          onRetry={() => { void currentUser.refetch() }}
          isRetrying={currentUser.isFetching}
        />
      </PageShell>
    )
  }

  if (currentUser.isLoading || !currentUser.data) {
    return (
      <PageShell>
        <p className="text-sm text-muted-foreground">Cargando información…</p>
      </PageShell>
    )
  }

  const isAdmin = currentUser.data.isAdmin === true

  if (hasFullAccess(isAdmin)) return <StockDashboard />
  return <StaffHome />
}

export default Home
