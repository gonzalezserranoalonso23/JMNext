import { useMemo } from 'react'
import { ChartNoAxesCombined } from 'lucide-react'
import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'
import { Alert } from '@/components/atoms/alert'
import Skeleton from '@/components/atoms/skeleton'
import { formatMoney } from '@/utils/commonFunctions'
import { SalesCard } from './SalesCard'
import DashboardError from './DashboardError'
import type { MonthlySalesTotal } from '@/types/dailyInformation'

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export const monthlySalesProjection = (monthly: MonthlySalesTotal[], latestDay = '') => {
  const history: [string, number][] = monthly.map(({ month, totalSales }) => [month, Number(totalSales) || 0])
  const currentMonth = latestDay.slice(0, 7)
  const currentTotal = history.find(([month]) => month === currentMonth)?.[1] || 0
  const elapsedDays = Number(latestDay.slice(8, 10)) || 0
  const [year, month] = currentMonth ? currentMonth.split('-').map(Number) : [0, 0]
  const daysInMonth = year && month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 0
  const isPartialMonth = Boolean(elapsedDays && daysInMonth && elapsedDays < daysInMonth)
  const completed = history.filter(([key]) => key !== currentMonth || !isPartialMonth)
  const average = completed.length
    ? completed.reduce((sum, [, value]) => sum + value, 0) / completed.length
    : 0
  const recentCompleted = completed.slice(-3)
  const nextMonthProjection = recentCompleted.length
    ? recentCompleted.reduce((sum, [, value]) => sum + value, 0) / recentCompleted.length
    : 0
  const projection = isPartialMonth
    ? (currentTotal / elapsedDays) * daysInMonth
    : nextMonthProjection
  return { history, average, projection, currentMonth, isPartialMonth, elapsedDays, daysInMonth }
}

const MonthlySalesProjectionDashboard = () => {
  const { data: dashboard, isLoading, isError, refetch, isFetching } = useGetDailyInformationDashboard()
  const { history, average, projection, currentMonth, isPartialMonth, elapsedDays, daysInMonth } = useMemo(
    () => monthlySalesProjection(dashboard?.monthly || [], dashboard?.latest?.date || ''),
    [dashboard]
  )

  return (
    <SalesCard
      id="monthly-sales-projection-title"
      title="Ventas mensuales y proyección"
      icon={ChartNoAxesCombined}
      aside={<p className="text-sm text-muted-foreground">Histórico por mes</p>}
    >
      {isError ? (
        <DashboardError
          message="No se pudo cargar el histórico mensual."
          onRetry={() => { void refetch() }}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : !history.length ? (
        <Alert className="text-amber-700 dark:text-amber-300">Aún no hay ventas para graficar.</Alert>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Promedio histórico</p>
              <p className="mt-1 text-lg font-bold">{formatMoney(average)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{isPartialMonth ? 'Proyección de cierre' : 'Proyección siguiente mes'}</p>
              <p className="mt-1 text-lg font-bold text-accent-foreground">{formatMoney(projection)}</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-sm text-muted-foreground">Meses registrados</p>
              <p className="mt-1 text-lg font-bold">{history.length}</p>
            </div>
          </div>
          <div className="chart-surface mt-4 overflow-x-auto">
            <svg viewBox="0 0 900 280" className="h-auto min-h-64 min-w-0 w-full" role="img" aria-label="Ventas totales por mes y proyección">
              {(() => {
                const left = 72
                const right = 24
                const top = 24
                const bottom = 48
                const width = 900 - left - right
                const height = 280 - top - bottom
                const max = Math.max(1, ...history.map(([, value]) => value), average, projection)
                const pointX = (index: number) => left + (history.length === 1 ? width / 2 : (index / (history.length - 1)) * width)
                const pointY = (value: number) => top + height - (value / max) * height
                const lastX = pointX(history.length - 1)
                const projectionX = Math.min(858, lastX + 76)
                return (
                  <>
                    {[0, max / 2, max].map((tick) => (
                      <g key={tick}>
                        <line x1={left} x2={876} y1={pointY(tick)} y2={pointY(tick)} stroke="var(--border)" strokeDasharray="3 4" />
                        <text x={left - 10} y={pointY(tick) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">{formatMoney(tick)}</text>
                      </g>
                    ))}
                    <line x1={left} x2={876} y1={pointY(average)} y2={pointY(average)} stroke="var(--primary)" strokeDasharray="7 5" />
                    <text x="876" y={pointY(average) - 7} textAnchor="end" className="fill-primary text-[11px]">Promedio</text>
                    <polyline
                      points={history.map(([, value], index) => `${pointX(index)},${pointY(value)}`).join(' ')}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {history.map(([month, value], index) => {
                      const cx = pointX(index)
                      const cy = pointY(value)
                      return <g key={month}><circle cx={cx} cy={cy} r="6" fill="var(--primary)" stroke="var(--card)" strokeWidth="3"><title>{`${month}: ${formatMoney(value)}`}</title></circle><text x={cx} y="260" textAnchor="middle" className="fill-muted-foreground text-[11px]">{`${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`}</text></g>
                    })}
                    <line x1={lastX} x2={projectionX} y1={pointY(history[history.length - 1][1])} y2={pointY(projection)} stroke="var(--primary)" strokeDasharray="4 4" />
                    <circle cx={projectionX} cy={pointY(projection)} r="7" fill="var(--card)" stroke="var(--primary)" strokeWidth="3"><title>{`Proyección: ${formatMoney(projection)}`}</title></circle>
                    <text x={projectionX} y="260" textAnchor="middle" className="fill-primary text-[11px]">Proyección</text>
                  </>
                )
              })()}
            </svg>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-label="Glosario de la gráfica">
            <span className="inline-flex items-center gap-2">
              <span className="h-0.5 w-6 bg-primary" aria-hidden="true" />
              Línea de ventas reales
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-primary" aria-hidden="true" />
              Punto = total vendido del mes
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-0.5 w-6 border-t-2 border-dashed border-primary" aria-hidden="true" />
              Promedio histórico
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-2.5 rounded-full border-2 border-primary bg-card" aria-hidden="true" />
              {isPartialMonth ? 'Proyección de cierre del mes' : 'Proyección siguiente mes'}
            </span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {isPartialMonth
              ? `${currentMonth}: se proyecta el cierre con el ritmo de ${elapsedDays} de ${daysInMonth} días registrados.`
              : 'La proyección usa el promedio de los últimos tres meses completos.'}
          </p>
        </>
      )}
    </SalesCard>
  )
}

export default MonthlySalesProjectionDashboard
