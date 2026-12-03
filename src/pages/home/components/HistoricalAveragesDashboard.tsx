import { useMemo } from 'react'
import { useGetAllDailyInformations } from '@/features/dailyInformation.features'
import { Alert } from '@/components/atoms/alert'
import { formatMoney } from '@/utils/commonFunctions'
import { formatDate, isoDay } from '@/utils/dateDisplay'
import { SalesCard, SalesFigures } from './SalesCard'

const numberOf = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const average = (records, field) => {
  if (!records.length) return 0
  return records.reduce((total, record) => total + numberOf(record[field]), 0) /
    records.length
}

const HistoricalAveragesDashboard = () => {
  const { data: records = [], isLoading, isError } = useGetAllDailyInformations()
  const firstRecordDate = useMemo(() => {
    const dates = records.map((record) => isoDay(record.date)).filter(Boolean)
    return dates.sort()[0] || ''
  }, [records])
  const averageCashSales = average(records, 'cashSales')
  const averageCardSales = average(records, 'cardSales')
  const averageTransactions = average(records, 'totalTransactions')

  return (
    <SalesCard
      id="historical-averages-title"
      title="Promedios históricos"
      aside={
        <p className="text-sm text-muted-foreground">
          {firstRecordDate
            ? `Registros desde ${formatDate(firstRecordDate)}`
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
