import CashVault from '@/pages/cash-vault/CashVault'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function CashVaultPage(pageProps) {
  return <ProtectedPage {...pageProps}><CashVault /></ProtectedPage>
}
