import Attendance from '@/pages/attendance/Attendance'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function AttendancePage(pageProps) {
  return <ProtectedPage {...pageProps}><Attendance /></ProtectedPage>
}
