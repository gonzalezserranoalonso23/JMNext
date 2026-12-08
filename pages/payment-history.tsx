import PaymentHistory from '@/pages/payroll/PaymentHistory'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function PaymentHistoryPage(pageProps) {
  return <ProtectedPage {...pageProps}><PaymentHistory /></ProtectedPage>
}
