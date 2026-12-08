import PayrollCatalog from '@/pages/payroll/PayrollCatalog'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function HourTypesPage(pageProps) {
  return <ProtectedPage {...pageProps}><PayrollCatalog /></ProtectedPage>
}
