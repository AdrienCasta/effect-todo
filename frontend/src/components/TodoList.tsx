import { useTodos } from "@/hooks/useTodos"
import { TodoItem } from "./TodoItem"

export function TodoList() {
  const { data: todos, error, isLoading } = useTodos()

  if (isLoading) return <p className="text-muted-foreground text-sm">Loading…</p>
  if (error) return <p className="text-destructive text-sm">Failed to load todos.</p>
  if (!todos?.length) return <p className="text-muted-foreground text-sm">No todos yet.</p>

  return (
    <div className="flex flex-col gap-3">
      {todos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </div>
  )
}
