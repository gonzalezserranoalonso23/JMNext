import PageShell from '@/components/templates/PageShell'
import DailyInformationDashboard from './DailyInformationDashboard'
import WeeklySalesDashboard from './WeeklySalesDashboard'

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
          <WeeklySalesDashboard />
        </div>
      </section>
    </PageShell>
  )
}

export default StockDashboard
