import CashHistory from '@/pages/cash/CashHistory'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function CashHistoryPage(pageProps) {
  return <ProtectedPage {...pageProps}><CashHistory /></ProtectedPage>
}
