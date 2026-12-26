import ChatHistory from '@/pages/reports/ChatHistory'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function ChatHistoryPage(pageProps: ProtectedPageData) {
  return (
    <ProtectedPage {...pageProps}>
      <ChatHistory />
    </ProtectedPage>
  )
}
