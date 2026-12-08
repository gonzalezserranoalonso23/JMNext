import Home from '@/pages/home/Home'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function HomePage(pageProps) {
  return (
    <ProtectedPage {...pageProps}>
      <Home />
    </ProtectedPage>
  )
}
