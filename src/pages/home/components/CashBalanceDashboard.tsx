import { Alert } from '@/components/atoms/alert'
import Skeleton from '@/components/atoms/skeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/atoms/card'
import { hasFullAccess } from '@/auth/access'
import { useIsAdmin } from '@/features/users.features'
import { useRecordMovements } from '@/features/recordMovements.features'
import { formatMoney } from '@/utils/commonFunctions'
import { todayMexicoCity } from '@/utils/dateDisplay'
import { cn } from '@/lib/utils'

export const cashBalanceReducer = (totals, movement) => {
  const amount = Number(movement?.amount)
  const value = Number.isFinite(amount) ? amount : 0

  if (movement?.type === 'entrada') {
    return { ...totals, entries: totals.entries + value }
  }

  if (movement?.type === 'salida') {
    return { ...totals, exits: totals.exits + value }
  }

  return totals
}

const EMPTY_TOTALS = { entries: 0, exits: 0 }

export const getCashBalanceTotals = (movements = []) =>
  movements.reduce(cashBalanceReducer, EMPTY_TOTALS)

const CashBalanceDashboard = () => {
  const isAdmin = useIsAdmin()
  const today = todayMexicoCity()
  const query = useRecordMovements({
    from: today,
    to: today,
    enabled: hasFullAccess(isAdmin)
  })

  if (!hasFullAccess(isAdmin)) return null

  const totals = getCashBalanceTotals(query.data)
  const balance = totals.entries - totals.exits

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
            <span>En caja</span>
            <span
              className={cn(
                'min-w-0 break-words text-right text-lg tabular-nums sm:text-xl',
                balance < 0 ? 'text-destructive' : 'text-foreground'
              )}
            >
              {query.isLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                formatMoney(balance)
              )}
            </span>
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 px-0">
        {query.isError && (
          <Alert variant="destructive">
            No se pudo cargar el saldo de caja.
          </Alert>
        )}
        <dl className="grid grid-cols-2 gap-4">
          <div className="min-w-0">
            <dt className="text-sm font-medium text-muted-foreground">Entradas</dt>
            <dd className="mt-1 break-words text-lg font-semibold text-emerald-600 tabular-nums">
              {query.isLoading ? <Skeleton className="h-7 w-24" /> : formatMoney(totals.entries)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm font-medium text-muted-foreground">Salidas</dt>
            <dd className="mt-1 break-words text-lg font-semibold text-destructive tabular-nums">
              {query.isLoading ? <Skeleton className="h-7 w-24" /> : formatMoney(totals.exits)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}

export default CashBalanceDashboard
