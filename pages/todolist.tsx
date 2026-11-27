import ToDoList from '@/pages/todolist/ToDoList'
import ProtectedPage from '@/components/templates/ProtectedPage'

export default function ToDoListPage() {
  return <ProtectedPage><ToDoList /></ProtectedPage>
}
