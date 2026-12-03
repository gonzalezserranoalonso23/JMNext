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

const weekdayOf = (value) => {
  const day = isoDay(value)
  if (!day) return null
  const [year, month, date] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, date)).getUTCDay()
}

export const averageByWeekday = (records, field) => {
  const totals = new Map(WEEKDAYS.map(({ index }) => [index, { total: 0, count: 0 }]))

  records.forEach((record) => {
    const weekday = weekdayOf(record.date)
    if (weekday === null) return
    const current = totals.get(weekday)
    current.total += Number(record[field]) || 0
    current.count += 1
  })

  return WEEKDAYS.map((weekday) => {
    const current = totals.get(weekday.index)
    return {
      ...weekday,
      average: current.count ? current.total / current.count : 0,
      count: current.count
    }
  })
}

export const averageSalesByWeekday = (records) =>
  averageByWeekday(records, 'totalSales')

const WeekdaySalesAverageChart = ({ records, loading, metric = 'sales' }) => {
  if (loading) {
    return <div className="h-64 w-full animate-pulse rounded-md bg-muted" />
  }

  const isTransactions = metric === 'transactions'
  const days = averageByWeekday(
    records,
    isTransactions ? 'totalTransactions' : 'totalSales'
  )
  const width = 720
  const height = 260
  const padding = { top: 16, right: 16, bottom: 34, left: 64 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const maxValue = Math.max(...days.map((day) => day.average), 1)
  const barWidth = chartWidth / days.length
  const formatAverage = (value) =>
    isTransactions
      ? value.toLocaleString('es-MX', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })
      : formatMoney(value)

  return (
    <figure
      aria-label={`Promedio de ${isTransactions ? 'transacciones' : 'ventas'} por día de la semana`}
    >
      <svg
        className="h-64 w-full overflow-visible text-muted-foreground"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Gráfica del promedio de ${isTransactions ? 'transacciones' : 'ventas'} por día de la semana`}
      >
        {[0, 0.5, 1].map((tick) => {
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
                {formatAverage(maxValue * tick)}
              </text>
            </g>
          )
        })}
        {days.map((day, index) => {
          const barHeight = (day.average / maxValue) * chartHeight
          const visibleBarHeight = day.average ? Math.max(2, barHeight) : 2
          const x = padding.left + index * barWidth + barWidth * 0.14
          const y = padding.top + chartHeight - visibleBarHeight

          return (
            <g key={day.index}>
              <title>
                {day.label}: {isTransactions
                  ? `${formatAverage(day.average)} transacciones promedio`
                  : `${formatAverage(day.average)} promedio`}
              </title>
              <rect
                x={x}
                y={y}
                width={barWidth * 0.72}
                height={visibleBarHeight}
                rx="2"
                className={day.count ? 'fill-primary' : 'fill-muted'}
              />
              <text
                x={x + barWidth * 0.36}
                y={height - 4}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px]"
              >
                {day.short}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

export default WeekdaySalesAverageChart
