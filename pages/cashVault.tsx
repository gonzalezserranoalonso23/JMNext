import CashVault from '@/pages/cash-vault/CashVault'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function CashVaultPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><CashVault /></ProtectedPage>
}
