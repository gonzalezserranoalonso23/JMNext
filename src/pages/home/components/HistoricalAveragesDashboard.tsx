import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'
import { Clock } from 'lucide-react'
import { formatMoney } from '@/utils/commonFunctions'
import { SalesCard, SalesFigures } from './SalesCard'
import DashboardError from './DashboardError'

const HistoricalAveragesDashboard = () => {
  const { data: dashboard, isLoading, isError, refetch, isFetching } = useGetDailyInformationDashboard()
  const historical = dashboard?.historical
  const averageCashSales = historical?.cashSales || 0
  const averageCardSales = historical?.cardSales || 0
  const averageTransactions = historical?.totalTransactions || 0

  return (
    <SalesCard
      id="historical-averages-title"
      title="Promedios históricos"
      icon={Clock}
      aside={
        <p className="text-sm text-muted-foreground">
          {historical?.registeredDays
            ? `${historical.registeredDays} días registrados`
            : 'Sin registros'}
        </p>
      }
    >
      {isError && <DashboardError
        message="No se pudieron cargar los promedios históricos."
        onRetry={() => { void refetch() }}
        isRetrying={isFetching}
      />}
      <SalesFigures
        loading={isLoading}
        items={[
          { label: 'Efectivo', value: formatMoney(averageCashSales) },
          { label: 'Tarjeta', value: formatMoney(averageCardSales) },
          {
            label: 'Transacciones',
            value: averageTransactions.toLocaleString('es-MX', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            })
          }
        ]}
      />
    </SalesCard>
  )
}

export default HistoricalAveragesDashboard
