import { useEffect, useMemo, useState } from 'react'
import { defineChart, barY } from '@tanstack/charts'
import { Chart } from '@tanstack/charts/react'
import { scaleBand } from '@tanstack/charts/scales/band'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import { tooltip } from '@tanstack/charts/tooltip'
import { addCalendarDays, isoDay } from '@/utils/dateDisplay'
import { formatMoney } from '@/utils/commonFunctions'
import Skeleton from '@/components/atoms/skeleton'
import type { DailySalesRecord } from '@/types/dailyInformation'

const numberOf = (value: unknown) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const MONTH_NAMES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre'
]

const formatChartDate = (value: unknown) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''))
  if (!match) return ''
  return `${Number(match[3])} de ${MONTH_NAMES[Number(match[2]) - 1]} de ${match[1]}`
}

export const dailySalesFromRecords = (records: DailySalesRecord[], from: string, to: string) => {
  const totalsByDay = new Map<string, number>()
  records.forEach((record) => {
    const date = isoDay(record.date)
    if (!date) return
    totalsByDay.set(
      date,
      (totalsByDay.get(date) || 0) + numberOf(record.totalSales)
    )
  })
  const days = []

  for (let date = from; date && date <= to; date = addCalendarDays(date, 1)) {
    days.push({ date, totalSales: totalsByDay.get(date) || 0 })
  }

  const firstRegisteredDay = days.findIndex((day) => totalsByDay.has(day.date))
  return firstRegisteredDay === -1 ? [] : days.slice(firstRegisteredDay)
}

const SalesByDayChart = ({ records, from, to, loading }: { records: DailySalesRecord[]; from: string; to: string; loading: boolean }) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const days = useMemo(
    () => dailySalesFromRecords(records, from, to),
    [records, from, to]
  )
  const definition = useMemo(
    () =>
      defineChart({
        marks: [
          barY(days, {
            x: 'date',
            y: 'totalSales',
            fill: 'var(--primary)',
            radius: 2
          })
        ],
        scales: {
          x: {
            scale: () => scaleBand<string>().padding(0.28),
            axis: { ticks: { count: 7, format: (value) => value.slice(8, 10) } }
          },
          y: {
            scale: scaleLinear().domain([
              Math.min(0, ...days.map((day) => day.totalSales)),
              Math.max(1, ...days.map((day) => day.totalSales))
            ]),
            nice: true,
            grid: true,
            axis: { ticks: { count: 3, format: formatMoney } }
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
            `${formatChartDate(point.datum.date)} — ${formatMoney(point.datum.totalSales)}`
        }
      }),
    [days]
  )

  if (loading || !mounted) return <Skeleton className="h-64 w-full" />
  if (!days.length) return null

  return (
    <figure className="chart-surface" aria-label="Ventas totales por día">
      <Chart
        definition={definition}
        height={256}
        initialWidth={720}
        className="w-full text-muted-foreground"
        ariaLabel="Gráfica de ventas totales por día"
      />
    </figure>
  )
}

export default SalesByDayChart
