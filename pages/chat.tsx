import Chat from '@/pages/chat/Chat'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps
export default function ChatPage(pageProps: ProtectedPageData) {
  return (
    <ProtectedPage {...pageProps}>
      <Chat />
    </ProtectedPage>
  )
}
