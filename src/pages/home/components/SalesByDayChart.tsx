import { addCalendarDays, formatDate, isoDay } from '@/utils/dateDisplay'
import { formatMoney } from '@/utils/commonFunctions'
import Skeleton from '@/components/atoms/skeleton'

const numberOf = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

export const dailySalesFromRecords = (records, from, to) => {
  const totalsByDay = new Map()
  records.forEach((record) => {
    const date = isoDay(record.date)
    if (!date) return
    totalsByDay.set(date, (totalsByDay.get(date) || 0) + numberOf(record.totalSales))
  })
  const days = []

  for (let date = from; date && date <= to; date = addCalendarDays(date, 1)) {
    days.push({ date, totalSales: totalsByDay.get(date) || 0 })
  }

  const firstRegisteredDay = days.findIndex((day) => totalsByDay.has(day.date))
  return firstRegisteredDay === -1 ? [] : days.slice(firstRegisteredDay)
}

const SalesByDayChart = ({ records, from, to, loading }) => {
  if (loading) return <Skeleton className="h-64 w-full" />

  const days = dailySalesFromRecords(records, from, to)
  if (!days.length) return null

  const width = 720
  const height = 260
  const padding = { top: 16, right: 16, bottom: 16, left: 64 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const maxValue = Math.max(...days.map((day) => day.totalSales), 1)
  const barWidth = chartWidth / days.length
  const labelStep = Math.max(1, Math.ceil(days.length / 7))
  const yTicks = [0, 0.5, 1]

  return (
    <figure aria-label="Ventas totales por día">
      <svg
        className="h-64 w-full overflow-visible text-muted-foreground"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Gráfica de ventas totales por día"
      >
        {yTicks.map((tick) => {
          const y = padding.top + chartHeight * (1 - tick)
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                className="stroke-border"
              />
              <text
                x={padding.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[11px]"
              >
                {formatMoney(maxValue * tick)}
              </text>
            </g>
          )
        })}
        {days.map((day, index) => {
          const barHeight = (day.totalSales / maxValue) * chartHeight
          const visibleBarHeight = day.totalSales ? Math.max(2, barHeight) : 2
          const x = padding.left + index * barWidth + barWidth * 0.14
          const y = padding.top + chartHeight - visibleBarHeight
          const showLabel = index % labelStep === 0 || index === days.length - 1

          return (
            <g key={day.date}>
              <title>
                {formatDate(day.date, 'es-MX', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}{' '}
                — {formatMoney(day.totalSales)}
              </title>
              <rect
                x={x}
                y={y}
                width={Math.max(2, barWidth * 0.72)}
                height={visibleBarHeight}
                rx="2"
                className={day.totalSales ? 'fill-primary' : 'fill-muted'}
              />
              {showLabel && (
                <text
                  x={x + barWidth * 0.36}
                  y={height - 2}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[11px]"
                >
                  {day.date.slice(8, 10)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

export default SalesByDayChart
