import Skeleton from '@/components/atoms/skeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/atoms/card'
import { Wallet } from 'lucide-react'
import { useRecordMovementSummary } from '@/features/recordMovements.features'
import { formatMoney } from '@/utils/commonFunctions'
import { cn } from '@/lib/utils'
import DashboardError from './DashboardError'

const CashBalanceDashboard = () => {
  const query = useRecordMovementSummary()
  const balance = query.data?.balance
  const hasBalance = typeof balance === 'number' && Number.isFinite(balance)

  return (
    <Card
      as="section"
      className="min-w-0 gap-4 p-4 sm:p-6"
      aria-labelledby="cash-balance-title"
    >
      <CardHeader className="px-0">
        <CardTitle className="w-full">
          <h2
            id="cash-balance-title"
            className="flex w-full items-center justify-between gap-4 text-lg font-semibold"
          >
            <span className="inline-flex items-center gap-3">
              <Wallet className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>En caja</span>
            </span>
            <span
              className={cn(
                'min-w-0 break-words text-right text-lg tabular-nums sm:text-xl',
                hasBalance && balance < 0
                  ? 'text-destructive'
                  : 'text-foreground'
              )}
            >
              {query.isLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : hasBalance ? (
                formatMoney(balance)
              ) : (
                '—'
              )}
            </span>
          </h2>
        </CardTitle>
      </CardHeader>
      {query.isError && !hasBalance && (
        <CardContent className="px-0">
          <DashboardError
            message="No se pudo cargar el saldo de caja."
            onRetry={() => { void query.refetch() }}
            isRetrying={query.isFetching}
          />
        </CardContent>
      )}
      {query.isError && hasBalance && (
        <CardContent className="px-0 text-sm text-muted-foreground" role="status">
          No se pudo actualizar el saldo. Se muestra el último valor disponible.
        </CardContent>
      )}
    </Card>
  )
}

export default CashBalanceDashboard
