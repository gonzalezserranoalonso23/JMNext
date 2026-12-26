import ToDoList from '@/pages/todolist/ToDoList'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function ToDoListPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><ToDoList /></ProtectedPage>
}
