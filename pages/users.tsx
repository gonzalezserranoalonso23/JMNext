import Users from '@/pages/users/Users'
import ProtectedPage from '@/components/templates/ProtectedPage'

export default function UsersPage() {
  return <ProtectedPage><Users /></ProtectedPage>
}
