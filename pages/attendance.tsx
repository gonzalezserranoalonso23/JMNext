import Attendance from '@/pages/attendance/Attendance'
import ProtectedPage from '@/components/templates/ProtectedPage'

export default function AttendancePage() {
  return <ProtectedPage><Attendance /></ProtectedPage>
}
