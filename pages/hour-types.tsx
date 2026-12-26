import PayrollCatalog from '@/pages/payroll/PayrollCatalog'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function HourTypesPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><PayrollCatalog /></ProtectedPage>
}
