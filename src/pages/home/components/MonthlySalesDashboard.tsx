import { useMemo, useState } from 'react'
import {
  useGetDailyInformationChart,
  useGetDailyInformationPages
} from '@/features/dailyInformation.features'
import {
  addCalendarDays,
  formatDate,
  isoDay,
  todayMexicoCity
} from '@/utils/dateDisplay'
import { formatMoney } from '@/utils/commonFunctions'
import { Alert } from '@/components/atoms/alert'
import SalesByDayChart from './SalesByDayChart'
import { SalesCard, SalesFigures } from './SalesCard'

export const monthlySalesReducer = (totals, record) => {
  const numberOf = (value) => {
    const number = Number(value)
    return Number.isFinite(number) ? number : 0
  }

  return {
    totalSales: totals.totalSales + numberOf(record.totalSales),
    cashSales: totals.cashSales + numberOf(record.cashSales),
    cardSales: totals.cardSales + numberOf(record.cardSales),
    totalTransactions:
      totals.totalTransactions + numberOf(record.totalTransactions)
  }
}

const EMPTY_TOTALS = {
  totalSales: 0,
  cashSales: 0,
  cardSales: 0,
  totalTransactions: 0
}

const MonthlySalesDashboard = () => {
  const latestQuery = useGetDailyInformationPages('', true, '', '')
  const latestRecords =
    latestQuery.data?.pages?.flatMap((page) => page.data || []) || []
  const latestRecordDate = latestRecords
    .map((record) => isoDay(record.date))
    .filter(Boolean)
    .sort()
    .at(-1)
  const to = latestRecordDate || (latestQuery.data ? todayMexicoCity() : '')
  const [days, setDays] = useState(7)
  const from = to ? addCalendarDays(to, -(days - 1)) : ''
  const {
    data: records = [],
    isLoading,
    isError
  } = useGetDailyInformationChart(from, to, Boolean(to))
  const totals = useMemo(
    () => records.reduce(monthlySalesReducer, EMPTY_TOTALS),
    [records]
  )

  return (
    <SalesCard
      id="monthly-sales-title"
      title={`Ventas de los últimos ${days} días`}
      headerClassName="w-full flex-row items-center justify-between gap-3"
      aside={
        <div className="flex items-center gap-3">
          <p className="hidden text-sm text-muted-foreground sm:block">
            {from && to
              ? `${formatDate(from)} – ${formatDate(to)}`
              : 'Cargando rango…'}
          </p>
          <div className="w-48 shrink-0">
            <select
              id="sales-by-day-range"
              aria-label="Rango de ventas"
              className="h-7 w-full min-w-0 touch-manipulation rounded-md border border-input bg-transparent px-3 py-0 text-sm shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
              style={{ height: '28px', minHeight: '28px' }}
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            >
            {[7, 15, 30, 60].map((option) => (
                <option key={option} value={option}>
                  Últimos {option} días
                </option>
              ))}
            </select>
          </div>
        </div>
      }
    >
      {isError && (
        <Alert variant="destructive">
          No se pudieron cargar las ventas de los últimos {days} días.
        </Alert>
      )}
      <SalesFigures
        loading={isLoading}
        items={[
          { label: 'Ventas totales', value: formatMoney(totals.totalSales) },
          { label: 'Efectivo total', value: formatMoney(totals.cashSales) },
          { label: 'Tarjeta total', value: formatMoney(totals.cardSales) },
          { label: 'Transacciones totales', value: totals.totalTransactions }
        ]}
      />
      <SalesByDayChart
        records={records}
        from={from}
        to={to}
        loading={isLoading}
      />
    </SalesCard>
  )
}

export default MonthlySalesDashboard
