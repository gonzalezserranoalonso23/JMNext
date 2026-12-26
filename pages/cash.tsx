import Cash from '@/pages/cash/Cash'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function CashPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><Cash /></ProtectedPage>
}
