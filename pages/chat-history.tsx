import ChatHistory from '@/pages/reports/ChatHistory'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function ChatHistoryPage(pageProps) {
  return (
    <ProtectedPage {...pageProps}>
      <ChatHistory />
    </ProtectedPage>
  )
}
