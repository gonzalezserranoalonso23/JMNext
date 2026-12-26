import Attendance from '@/pages/attendance/Attendance'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function AttendancePage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><Attendance /></ProtectedPage>
}
