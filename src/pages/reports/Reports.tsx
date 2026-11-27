import { lazy, Suspense } from 'react'
import PageShell from '@/components/templates/PageShell'
import Loading from '@/components/atoms/Loading'

const ReportsSalesAndMovements = lazy(
  () => import('./components/ReportsSalesAndMovements')
)

const Reports = () => {
  return (
    <PageShell>
      <Suspense
        fallback={
          <div className="flex min-h-[28rem] items-center justify-center">
            <Loading fullScreen={false} />
          </div>
        }
      >
        <ReportsSalesAndMovements />
      </Suspense>
    </PageShell>
  )
}

export default Reports
