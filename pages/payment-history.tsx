import PaymentHistory from '@/pages/payroll/PaymentHistory'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function PaymentHistoryPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><PaymentHistory /></ProtectedPage>
}
