import Reports from '@/pages/reports/Reports'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function ReportsPage(pageProps) {
  return <ProtectedPage {...pageProps}><Reports /></ProtectedPage>
}
