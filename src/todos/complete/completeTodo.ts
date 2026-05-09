import { Context, Effect } from "effect";
import { type Todo, DataCorruptionError, InfraError, NoTodoFound, TodoAlreadyCompleted } from "../shared";
import { AppClock } from "../clock";

export class CompleteTodoRepository extends Context.Tag("CompleteTodoRepository")<
  CompleteTodoRepository,
  {
    readonly findById: (id: string) => Effect.Effect<Todo, NoTodoFound | InfraError | DataCorruptionError>;
    readonly complete: (id: string, completedAt: Date) => Effect.Effect<void, InfraError>;
  }
>() {}

export function completeTodo(id: string) {
  return Effect.gen(function* () {
    const repo = yield* CompleteTodoRepository;
    const todo = yield* repo.findById(id);
    if (todo.completedAt !== null) return yield* new TodoAlreadyCompleted();
    const clock = yield* AppClock;
    const now = yield* clock.now();
    yield* repo.complete(id, now);
  });
}
