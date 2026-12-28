import PageShell from '@/components/templates/PageShell'
import TodaySuppliers from './TodaySuppliers'
import DailyInformationDashboard from './DailyInformationDashboard'
import HistoricalAveragesDashboard from './HistoricalAveragesDashboard'
import MonthlySalesProjectionDashboard from './MonthlySalesProjectionDashboard'
import MonthlySalesDashboard from './MonthlySalesDashboard'
import MonthlySalesTrendDashboard from './MonthlySalesTrendDashboard'
import WeekdaySalesAveragesDashboard from './WeekdaySalesAveragesDashboard'
import CashBalanceDashboard from './CashBalanceDashboard'
import MobileDeferredSection from './MobileDeferredSection'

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
          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            <DailyInformationDashboard />
            <CashBalanceDashboard />
          </div>
          <TodaySuppliers />
          <MobileDeferredSection>
            <MonthlySalesDashboard />
          </MobileDeferredSection>
          <MobileDeferredSection>
            <MonthlySalesTrendDashboard />
          </MobileDeferredSection>
          <MobileDeferredSection>
            <WeekdaySalesAveragesDashboard />
          </MobileDeferredSection>
          <MobileDeferredSection>
            <HistoricalAveragesDashboard />
          </MobileDeferredSection>
          <MobileDeferredSection>
            <MonthlySalesProjectionDashboard />
          </MobileDeferredSection>
        </div>
      </section>
    </PageShell>
  )
}

export default StockDashboard
