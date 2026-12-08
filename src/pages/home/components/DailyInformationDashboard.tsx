import { useState } from 'react'
import {
  useGetAllDailyInformations,
  useGetDailyInformation
} from '@/features/dailyInformation.features'
import { Input } from '@/components/atoms/input'
import { formatMoney } from '@/utils/commonFunctions'
import { latestSalesDate } from '@/utils/dateDisplay'
import { SalesCard, SalesFigures } from './SalesCard'

const DailyInformationDashboard = () => {
  const [selectedDate, setSelectedDate] = useState('')
  const { data: records = [], isLoading, isError } = useGetAllDailyInformations()
  const dailyRecords = Array.isArray(records) ? records : []
  const selected = selectedDate || latestSalesDate(dailyRecords)
  const dailyQuery = useGetDailyInformation(selectedDate)
  const record = selectedDate
    ? dailyQuery.data
    : dailyRecords.find((item) => item.date === selected)
  const recordLoading = isLoading || Boolean(selectedDate && dailyQuery.isLoading)
  const recordError = isError || Boolean(selectedDate && dailyQuery.isError)

  return (
    <SalesCard
      id="daily-summary-title"
      title="Ventas por día"
      headerClassName="w-full flex-row items-center justify-between gap-3"
      aside={
        <div className="w-48 shrink-0">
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
      {recordError && (
        <p className="mb-4 text-sm text-destructive">
          No se pudieron cargar las ventas anteriores.
        </p>
      )}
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
