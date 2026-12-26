import Suppliers from '@/pages/suppliers/Suppliers'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function SuppliersPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><Suppliers /></ProtectedPage>
}
