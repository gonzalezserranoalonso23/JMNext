import Users from '@/pages/users/Users'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function UsersPage(pageProps) {
  return <ProtectedPage {...pageProps}><Users /></ProtectedPage>
}
