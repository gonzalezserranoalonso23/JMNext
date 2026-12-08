import ToDoList from '@/pages/todolist/ToDoList'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function ToDoListPage(pageProps) {
  return <ProtectedPage {...pageProps}><ToDoList /></ProtectedPage>
}
