import Chat from '@/pages/chat/Chat'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps
export default function ChatPage(pageProps) {
  return (
    <ProtectedPage {...pageProps}>
      <Chat />
    </ProtectedPage>
  )
}
