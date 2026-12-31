import { useMemo } from 'react'
import { ChartColumnIncreasing, ChartLine } from 'lucide-react'
import { useGetDailyInformationPages } from '@/features/dailyInformation.features'
import { formatDate, mondayMexicoCity, sundayMexicoCity } from '@/utils/dateDisplay'
import { formatMoney } from '@/utils/commonFunctions'
import { Alert } from '@/components/atoms/alert'
import { SalesCard, SalesFigures } from './SalesCard'
interface WeeklyRecord { cashSales?: number; cardSales?: number; totalTransactions?: number }
interface WeeklyTotals { cashSales: number; cardSales: number; totalTransactions: number; registeredDays: number }

export const weeklySalesReducer = (totals: WeeklyTotals, record: WeeklyRecord): WeeklyTotals => {
  const numberOf = (value: unknown) => {
    const number = Number(value)
    return Number.isFinite(number) ? number : 0
  }

  return {
    cashSales: totals.cashSales + numberOf(record.cashSales),
    cardSales: totals.cardSales + numberOf(record.cardSales),
    totalTransactions:
      totals.totalTransactions + numberOf(record.totalTransactions),
    registeredDays: (Number(totals.registeredDays) || 0) + 1
  }
}

const EMPTY_TOTALS = {
  cashSales: 0,
  cardSales: 0,
  totalTransactions: 0,
  registeredDays: 0
}

const average = (value: number, days: number) => (days ? value / days : 0)

const WeeklySalesDashboard = () => {
  const from = mondayMexicoCity()
  const to = sundayMexicoCity()
  const { data, isLoading, isError } = useGetDailyInformationPages(
    '',
    true,
    from,
    to
  )
  const records = data?.pages?.flatMap((page) => page.data || []) || []
  const totals = useMemo(
    () => records.reduce(weeklySalesReducer, EMPTY_TOTALS),
    [records]
  )
  const averageCashSales = average(totals.cashSales, totals.registeredDays)
  const averageCardSales = average(totals.cardSales, totals.registeredDays)
  const averageTransactions = average(
    totals.totalTransactions,
    totals.registeredDays
  )

  return (
    <>
      <SalesCard
        id="weekly-sales-title"
        title="Ventas de esta semana"
        icon={ChartColumnIncreasing}
        aside={
          <p className="text-sm text-muted-foreground">
            {formatDate(from)} – {formatDate(to)}
          </p>
        }
      >
        {isError && (
          <Alert variant="destructive">
            No se pudieron cargar las ventas de esta semana.
          </Alert>
        )}
        <SalesFigures
          loading={isLoading}
          items={[
            {
              label: 'Efectivo total',
              value: formatMoney(totals.cashSales)
            },
            {
              label: 'Tarjeta total',
              value: formatMoney(totals.cardSales)
            },
            {
              label: 'Transacciones totales',
              value: totals.totalTransactions
            }
          ]}
        />
      </SalesCard>

      <SalesCard id="weekly-averages-title" title="Promedios" icon={ChartLine}>
        <SalesFigures
          loading={isLoading}
          items={[
            {
              label: 'Efectivo',
              value: formatMoney(averageCashSales)
            },
            {
              label: 'Tarjeta',
              value: formatMoney(averageCardSales)
            },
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
    </>
  )
}

export default WeeklySalesDashboard
