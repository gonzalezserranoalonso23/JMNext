import RecordMovements from '@/pages/record-movements/RecordMovements'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function ReportRecordMovementPage(pageProps) {
  return <ProtectedPage {...pageProps}><RecordMovements /></ProtectedPage>
}
