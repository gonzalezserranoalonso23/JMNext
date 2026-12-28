import { useState } from 'react'
import {
  useGetDailyInformationDashboard,
  useGetDailyInformation
} from '@/features/dailyInformation.features'
import { Input } from '@/components/atoms/input'
import { formatMoney } from '@/utils/commonFunctions'
import { SalesCard, SalesFigures } from './SalesCard'
import DashboardError from './DashboardError'

const DailyInformationDashboard = () => {
  const [selectedDate, setSelectedDate] = useState('')
  const dashboardQuery = useGetDailyInformationDashboard()
  const { data: dashboard, isLoading, isError } = dashboardQuery
  const selected = selectedDate || dashboard?.latest?.date || ''
  const dailyQuery = useGetDailyInformation(selectedDate)
  const record = selectedDate ? dailyQuery.data : dashboard?.latest
  const recordLoading = isLoading || Boolean(selectedDate && dailyQuery.isLoading)
  const recordError = isError || Boolean(selectedDate && dailyQuery.isError)

  return (
    <SalesCard
      id="daily-summary-title"
      title="Ventas por día"
      headerClassName="w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"
      aside={
        <div className="w-full min-w-0 sm:w-48 sm:shrink-0">
          <Input
            id="daily-information-date"
            aria-label="Fecha"
            className="h-7 py-0 text-sm"
            style={{ height: '28px', minHeight: '28px' }}
            type="date"
            value={selected}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        </div>
      }
    >
      {recordError && <DashboardError
        message="No se pudieron cargar las ventas anteriores."
        onRetry={() => { void (selectedDate ? dailyQuery.refetch() : dashboardQuery.refetch()) }}
        isRetrying={selectedDate ? dailyQuery.isFetching : dashboardQuery.isFetching}
      />}
      {!recordLoading && !recordError && !record && (
        <p className="mb-4 text-sm text-muted-foreground">
          No hay ventas anteriores para esta fecha.
        </p>
      )}
      <SalesFigures
        loading={recordLoading}
        items={[
          {
            label: 'Ventas totales',
            value: record ? formatMoney(record.totalSales) : '—'
          },
          {
            label: 'Efectivo',
            value: record ? formatMoney(record.cashSales) : '—'
          },
          {
            label: 'Tarjeta',
            value: record ? formatMoney(record.cardSales) : '—'
          },
          {
            label: 'Transacciones',
            value: record ? (record.totalTransactions ?? 0) : '—'
          }
        ]}
      />
    </SalesCard>
  )
}

export default DailyInformationDashboard
