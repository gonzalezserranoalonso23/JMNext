import RecordMovement from '@/pages/record-movement/RecordMovement'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function RecordMovementPage(pageProps) {
  return <ProtectedPage {...pageProps}><RecordMovement /></ProtectedPage>
}
