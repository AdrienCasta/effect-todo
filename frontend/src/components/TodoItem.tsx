import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { type Todo } from "@/api"
import { useTodoMutations } from "@/hooks/useTodos"

export function TodoItem({ todo }: { todo: Todo }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(todo.title)
  const [description, setDescription] = useState(todo.description)
  const [loading, setLoading] = useState(false)
  const { complete, remove, edit } = useTodoMutations()

  const completed = todo.completedAt !== null

  const handleEdit = async () => {
    if (!title.trim()) return
    setLoading(true)
    try {
      await edit(todo.id, title.trim(), description.trim())
      setEditing(false)
    } finally {
      setLoading(false)
    }
  }

  const handleComplete = async () => {
    setLoading(true)
    try { await complete(todo.id) } finally { setLoading(false) }
  }

  const handleDelete = async () => {
    setLoading(true)
    try { await remove(todo.id) } finally { setLoading(false) }
  }

  return (
    <Card className={completed ? "opacity-60" : ""}>
      <CardContent className="flex flex-col gap-2 pt-4">
        {editing ? (
          <>
            <Input value={title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)} />
            <Textarea
              value={description}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
              rows={2}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleEdit} disabled={loading || !title.trim()}>
                Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <span className={`font-medium ${completed ? "line-through" : ""}`}>
                  {todo.title}
                </span>
                {todo.description && (
                  <span className="text-sm text-muted-foreground">{todo.description}</span>
                )}
                <span className="text-xs text-muted-foreground">
                  {new Date(todo.dateCreated).toLocaleDateString()}
                </span>
              </div>
              {completed && <Badge variant="secondary">Done</Badge>}
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleComplete}
                disabled={completed || loading}
              >
                Complete
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditing(true)}
                disabled={completed || loading}
              >
                Edit
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleDelete}
                disabled={loading}
              >
                Delete
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
