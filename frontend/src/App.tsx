import { CreateTodoForm } from "@/components/CreateTodoForm"
import { TodoList } from "@/components/TodoList"

export default function App() {
  return (
    <main className="max-w-xl mx-auto px-4 py-8 flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Todos</h1>
      <CreateTodoForm />
      <TodoList />
    </main>
  )
}
