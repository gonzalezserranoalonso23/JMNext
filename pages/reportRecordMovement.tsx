import RecordMovements from '@/pages/record-movements/RecordMovements'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function ReportRecordMovementPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><RecordMovements /></ProtectedPage>
}
