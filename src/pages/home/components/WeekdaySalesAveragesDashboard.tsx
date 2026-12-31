import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { useGetDailyInformationDashboard } from '@/features/dailyInformation.features'
import { SalesCard } from './SalesCard'
import WeekdaySalesAverageChart from './WeekdaySalesAverageChart'

const WeekdaySalesAveragesDashboard = () => {
  const [metric, setMetric] = useState('sales')
  const { data: dashboard, isLoading, isError } = useGetDailyInformationDashboard()
  const isTransactions = metric === 'transactions'

  return (
    <SalesCard
      id="weekday-sales-averages-title"
      className="min-w-0"
      title={`Promedio de ${isTransactions ? 'transacciones' : 'ventas'} por día de la semana`}
      icon={CalendarDays}
      aside={
        <label className="flex w-full min-w-0 flex-col gap-1 text-sm text-muted-foreground sm:w-48">
          <span className="sr-only">Tipo de promedio</span>
          <select
            aria-label="Tipo de promedio"
            className="h-11 w-full min-w-0 touch-manipulation rounded-md border border-input bg-transparent px-3 py-0 text-sm shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
            value={metric}
            onChange={(event) => setMetric(event.target.value)}
          >
            <option value="sales">Ventas</option>
            <option value="transactions">Transacciones</option>
          </select>
        </label>
      }
    >
      {isError ? (
        <p className="text-sm text-destructive">
          No se pudieron cargar los promedios por día.
        </p>
      ) : (
        <WeekdaySalesAverageChart
          averages={dashboard?.weekday || []}
          loading={isLoading}
          metric={metric}
        />
      )}
    </SalesCard>
  )
}

export default WeekdaySalesAveragesDashboard
