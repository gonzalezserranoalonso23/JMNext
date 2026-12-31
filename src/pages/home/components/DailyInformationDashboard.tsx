import { useState } from 'react'
import {
  useGetDailyInformation
} from '@/features/dailyInformation.features'
import { CalendarDays } from 'lucide-react'
import { Input } from '@/components/atoms/input'
import { formatMoney } from '@/utils/commonFunctions'
import { SalesCard, SalesFigures } from './SalesCard'
import DashboardError from './DashboardError'
import { getBeforeDay } from '@/helpers/date'

const DailyInformationDashboard = () => {
  const [selectedDate, setSelectedDate] = useState('')
  const selected = selectedDate || getBeforeDay()
  const dailyQuery = useGetDailyInformation(selected)
  const record = dailyQuery.data
  const recordLoading = dailyQuery.isLoading
  const recordError = dailyQuery.isError

  return (
    <SalesCard
      id="daily-summary-title"
      title="Ventas por día"
      icon={CalendarDays}
      headerClassName="w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"
      aside={
        <div className="w-full min-w-0 sm:w-48 sm:shrink-0">
          <Input
            id="daily-information-date"
            aria-label="Fecha"
            className="h-11 py-0 text-sm"
            type="date"
            value={selected}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        </div>
      }
    >
      {recordError && <DashboardError
        message="No se pudieron cargar las ventas anteriores."
        onRetry={() => { void dailyQuery.refetch() }}
        isRetrying={dailyQuery.isFetching}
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
