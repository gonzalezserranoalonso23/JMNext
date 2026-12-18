import PageShell from '@/components/templates/PageShell'
import TodaySuppliers from './TodaySuppliers'
import DailyInformationDashboard from './DailyInformationDashboard'
import HistoricalAveragesDashboard from './HistoricalAveragesDashboard'
import MonthlySalesProjectionDashboard from './MonthlySalesProjectionDashboard'
import MonthlySalesDashboard from './MonthlySalesDashboard'
import MonthlySalesTrendDashboard from './MonthlySalesTrendDashboard'
import WeekdaySalesAveragesDashboard from './WeekdaySalesAveragesDashboard'

const StockDashboard = () => {
  return (
    <PageShell>
      <section className="mb-8" aria-labelledby="dashboard-title">
        <header className="mb-6">
          <h1
            id="dashboard-title"
            className="page-section-title text-foreground"
          >
            Dashboard
          </h1>
        </header>

        <div className="mb-6 flex flex-col gap-4">
          <DailyInformationDashboard />
          <TodaySuppliers />
          <MonthlySalesDashboard />
          <MonthlySalesTrendDashboard />
          <WeekdaySalesAveragesDashboard />
          <HistoricalAveragesDashboard />
          <MonthlySalesProjectionDashboard />
        </div>
      </section>
    </PageShell>
  )
}

export default StockDashboard
