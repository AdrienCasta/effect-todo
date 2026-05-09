import { Context, Effect } from "effect";
import { InfraError, NoTodoFound } from "./createTodo";

export class DeleteTodoRepository extends Context.Tag("DeleteTodoRepository")<
  DeleteTodoRepository,
  {
    readonly deleteById: (id: string) => Effect.Effect<void, NoTodoFound | InfraError>;
  }
>() {}

export function deleteTodo(id: string) {
  return Effect.flatMap(DeleteTodoRepository, (repo) => repo.deleteById(id));
}
