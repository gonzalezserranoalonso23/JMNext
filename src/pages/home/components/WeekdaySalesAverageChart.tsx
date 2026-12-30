import { useEffect, useMemo, useState } from 'react'
import { defineChart, barY } from '@tanstack/charts'
import { Chart } from '@tanstack/charts/react'
import { scaleBand } from '@tanstack/charts/scales/band'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import { tooltip } from '@tanstack/charts/tooltip'
import { formatMoney } from '@/utils/commonFunctions'
import { isoDay } from '@/utils/dateDisplay'

const WEEKDAYS = [
  { index: 1, label: 'Lunes', short: 'Lun' },
  { index: 2, label: 'Martes', short: 'Mar' },
  { index: 3, label: 'Miércoles', short: 'Mié' },
  { index: 4, label: 'Jueves', short: 'Jue' },
  { index: 5, label: 'Viernes', short: 'Vie' },
  { index: 6, label: 'Sábado', short: 'Sáb' },
  { index: 0, label: 'Domingo', short: 'Dom' }
]

interface SalesRecord { date: string; totalSales?: number; totalTransactions?: number }
interface Average { index: number; label: string; short: string; average: number; count: number }
const weekdayOf = (value: unknown) => {
  const day = isoDay(value)
  if (!day) return null
  const [year, month, date] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, date)).getUTCDay()
}

export const averageByWeekday = (records: SalesRecord[], field: keyof SalesRecord) => {
  const totals = new Map<number, { total: number; count: number }>(
    WEEKDAYS.map(({ index }) => [index, { total: 0, count: 0 }])
  )

  records.forEach((record) => {
    const weekday = weekdayOf(record.date)
    if (weekday === null) return
    const current = totals.get(weekday) ?? { total: 0, count: 0 }
    current.total += Number(record[field]) || 0
    current.count += 1
  })

  return WEEKDAYS.map((weekday) => {
    const current = totals.get(weekday.index) ?? { total: 0, count: 0 }
    return {
      ...weekday,
      average: current.count ? current.total / current.count : 0,
      count: current.count
    }
  })
}

export const averageSalesByWeekday = (records: SalesRecord[]) =>
  averageByWeekday(records, 'totalSales')

const WeekdaySalesAverageChart = ({ records = [], averages, loading, metric = 'sales' }: { records?: SalesRecord[]; averages?: Array<{ weekday: number; salesAverage?: number; transactionsAverage?: number; registeredDays?: number }>; loading: boolean; metric?: string }) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const isTransactions = metric === 'transactions'
  const definition = useMemo(() => {
    const days = averages
      ? WEEKDAYS.map((weekday) => {
          const summary = averages.find((item) => item.weekday === weekday.index)
          return {
            ...weekday,
            average: summary
              ? Number(summary[isTransactions ? 'transactionsAverage' : 'salesAverage']) || 0
              : 0,
            count: summary?.registeredDays || 0
          }
        })
      : averageByWeekday(records, isTransactions ? 'totalTransactions' : 'totalSales')
    const formatAverage = (value: number) =>
      isTransactions
        ? value.toLocaleString('es-MX', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          })
        : formatMoney(value)
    return defineChart({
      marks: [
        barY(days, {
          x: 'short',
          y: 'average',
          fill: (day) => (day.count ? 'var(--primary)' : 'var(--muted)'),
          radius: 2
        })
      ],
      scales: {
        x: { scale: () => scaleBand<string>().padding(0.28) },
        y: {
          scale: scaleLinear().domain([
            Math.min(0, ...days.map((day) => day.average)),
            Math.max(1, ...days.map((day) => day.average))
          ]),
          nice: true,
          grid: true,
          axis: { ticks: { count: 3, format: formatAverage } }
        }
      },
      theme: {
        foreground: 'var(--muted-foreground)',
        grid: 'var(--border)',
        background: 'var(--card)'
      },
      tooltip: {
        use: tooltip,
        format: (point) =>
          `${point.datum.label}: ${formatAverage(point.datum.average)} ${isTransactions ? 'transacciones promedio' : 'promedio'}`
      }
    })
  }, [records, isTransactions])

  if (loading || !mounted)
    return <div className="h-64 w-full animate-pulse rounded-md bg-muted" />

  return (
    <figure
      className="chart-surface"
      aria-label={`Promedio de ${isTransactions ? 'transacciones' : 'ventas'} por día de la semana`}
    >
      <Chart
        definition={definition}
        height={256}
        initialWidth={720}
        className="w-full text-muted-foreground"
        ariaLabel={`Gráfica del promedio de ${isTransactions ? 'transacciones' : 'ventas'} por día de la semana`}
      />
    </figure>
  )
}

export default WeekdaySalesAverageChart
