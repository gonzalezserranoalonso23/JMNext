import Reports from '@/pages/reports/Reports'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function ReportsPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><Reports /></ProtectedPage>
}
