import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'
import { Alert } from '@/components/atoms/alert'
import { formatMoney } from '@/utils/commonFunctions'
import { SalesCard, SalesFigures } from './SalesCard'

const HistoricalAveragesDashboard = () => {
  const { data: dashboard, isLoading, isError } = useGetDailyInformationDashboard()
  const historical = dashboard?.historical
  const averageCashSales = historical?.cashSales || 0
  const averageCardSales = historical?.cardSales || 0
  const averageTransactions = historical?.totalTransactions || 0

  return (
    <SalesCard
      id="historical-averages-title"
      title="Promedios históricos"
      aside={
        <p className="text-sm text-muted-foreground">
          {historical?.registeredDays
            ? `${historical.registeredDays} días registrados`
            : 'Sin registros'}
        </p>
      }
    >
      {isError && (
        <Alert variant="destructive">
          No se pudieron cargar los promedios históricos.
        </Alert>
      )}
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
