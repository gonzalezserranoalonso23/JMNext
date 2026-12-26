import RecordMovement from '@/pages/record-movement/RecordMovement'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function RecordMovementPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><RecordMovement /></ProtectedPage>
}
