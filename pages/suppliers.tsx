import Suppliers from '@/pages/suppliers/Suppliers'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function SuppliersPage(pageProps) {
  return <ProtectedPage {...pageProps}><Suppliers /></ProtectedPage>
}
