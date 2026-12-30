import { Alert } from '@/components/atoms/alert'
import Skeleton from '@/components/atoms/skeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/atoms/card'
import { useRecordMovements } from '@/features/recordMovements.features'
import { formatMoney } from '@/utils/commonFunctions'
import { cn } from '@/lib/utils'

export const getCashBalance = (summary: unknown) => {
  if (!summary || typeof summary !== 'object' || Array.isArray(summary)) return 0
  return Number((summary as { balance?: unknown }).balance) || 0
}

const CashBalanceDashboard = () => {
  const query = useRecordMovements({
    summary: true,
    enabled: true
  })

  const balance = getCashBalance(query.data)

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
      {query.isError && (
        <CardContent className="px-0">
          <Alert variant="destructive">
            No se pudo cargar el saldo de caja.
          </Alert>
        </CardContent>
      )}
    </Card>
  )
}

export default CashBalanceDashboard
