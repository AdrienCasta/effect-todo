import useSWR, { useSWRConfig } from "swr"
import { api, type Todo } from "@/api"

const KEY = "/todos"

export function useTodos() {
  return useSWR<Todo[]>(KEY, api.list)
}

export function useTodoMutations() {
  const { mutate } = useSWRConfig()
  const refresh = () => mutate(KEY)

  return {
    create: async (title: string, description?: string) => {
      await api.create({ title, description })
      await refresh()
    },
    complete: async (id: string) => {
      await api.complete(id)
      await refresh()
    },
    remove: async (id: string) => {
      await api.delete(id)
      await refresh()
    },
    edit: async (id: string, title: string, description: string) => {
      await api.edit(id, { title, description })
      await refresh()
    },
  }
}
