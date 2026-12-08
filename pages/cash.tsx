import Cash from '@/pages/cash/Cash'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function CashPage(pageProps) {
  return <ProtectedPage {...pageProps}><Cash /></ProtectedPage>
}
