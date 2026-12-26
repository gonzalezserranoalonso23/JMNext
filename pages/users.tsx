import Users from '@/pages/users/Users'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function UsersPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><Users /></ProtectedPage>
}
