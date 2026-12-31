import { useMemo } from 'react'
import { TrendingUp } from 'lucide-react'
import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'
import Skeleton from '@/components/atoms/skeleton'
import { formatMoney } from '@/utils/commonFunctions'
import { formatDate, isoDay } from '@/utils/dateDisplay'
import { SalesCard } from './SalesCard'
import DashboardError from './DashboardError'
import type {
  DailyInformationRecord,
  DailySalesRecord
} from '@/types/dailyInformation'

const numberOf = (value: unknown) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const previousMonth = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 2, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

export const monthlySalesTrend = (records: DailySalesRecord[]) => {
  const recordsByMonth = new Map<
    string,
    { day: number; record: DailySalesRecord }[]
  >()
  let latestDay = ''

  records.forEach((record) => {
    const day = isoDay(record.date)
    if (!day) return
    const month = day.slice(0, 7)
    if (!recordsByMonth.has(month)) recordsByMonth.set(month, [])
    recordsByMonth.get(month)?.push({ day: Number(day.slice(8, 10)), record })
    if (day > latestDay) latestDay = day
  })

  const currentMonth = latestDay.slice(0, 7)
  const elapsedDay = Number(latestDay.slice(8, 10))
  const priorMonth = currentMonth ? previousMonth(currentMonth) : ''
  const twoMonthsAgo = priorMonth ? previousMonth(priorMonth) : ''
  const totalThroughDay = (month: string) =>
    (recordsByMonth.get(month) || []).reduce(
      (total, item) =>
        item.day <= elapsedDay ? total + numberOf(item.record.totalSales) : total,
      0
    )
  const currentTotal = totalThroughDay(currentMonth)
  const priorTotal = totalThroughDay(priorMonth)
  const twoMonthsAgoTotal = totalThroughDay(twoMonthsAgo)
  const comparisonTotal = (priorTotal + twoMonthsAgoTotal) / 2
  const change = currentTotal - comparisonTotal
  const percentage = comparisonTotal
    ? Number(((change / comparisonTotal) * 100).toFixed(14))
    : null

  return {
    currentMonth,
    priorMonth,
    twoMonthsAgo,
    elapsedDay,
    currentTotal,
    priorTotal,
    twoMonthsAgoTotal,
    comparisonTotal,
    change,
    percentage
  }
}

const monthLabel = (month: string) =>
  month
    ? formatDate(`${month}-01`, 'es-MX', {
        month: 'long',
        year: 'numeric'
      })
    : 'Sin registros'

const MonthlySalesTrendDashboard = () => {
  const { data: dashboard, isLoading, isError, refetch, isFetching } = useGetDailyInformationDashboard()
  const records = dashboard?.recent || []
  const trend = useMemo(() => monthlySalesTrend(records), [records])
  const isGrowth = trend.change >= 0
  const hasComparison = trend.percentage !== null

  return (
    <SalesCard
      id="monthly-sales-trend-title"
      className="min-w-0"
      title="Tendencia mensual"
      icon={TrendingUp}
      aside={
        <p className="text-sm text-muted-foreground">
          Acumulado al día {trend.elapsedDay || '—'} · promedio de 2 meses
        </p>
      }
    >
      {isError ? (
        <DashboardError
          message="No se pudo cargar la tendencia mensual."
          onRetry={() => { void refetch() }}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-14 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground">
              {monthLabel(trend.currentMonth)}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
              {formatMoney(trend.currentTotal)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground">
              Promedio 2 meses anteriores
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
              {formatMoney(trend.comparisonTotal)}
            </p>
          </div>
          <div
            className={`col-span-2 min-w-0 sm:col-span-1 ${
              isGrowth
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-destructive'
            }`}
            aria-label={isGrowth ? 'Crecimiento mensual' : 'Decremento mensual'}
          >
            <p className="text-sm font-medium">
              {isGrowth ? 'Crecimiento' : 'Decremento'}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums">
              {hasComparison
                ? `${isGrowth ? '+' : ''}${(trend.percentage ?? 0).toFixed(2)}%`
                : 'Sin comparación'}
            </p>
          </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            {monthLabel(trend.priorMonth)}: {formatMoney(trend.priorTotal)} ·{' '}
            {monthLabel(trend.twoMonthsAgo)}: {formatMoney(trend.twoMonthsAgoTotal)}
          </p>
        </>
      )}
    </SalesCard>
  )
}

export default MonthlySalesTrendDashboard
