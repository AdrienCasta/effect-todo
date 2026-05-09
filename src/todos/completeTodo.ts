import { Context, Effect } from "effect";
import { type Todo, InfraError, NoTodoFound } from "./createTodo";
import { AppClock } from "./clock";

export class CompleteTodoRepository extends Context.Tag("CompleteTodoRepository")<
  CompleteTodoRepository,
  {
    readonly findById: (id: string) => Effect.Effect<Todo, NoTodoFound | InfraError>;
    readonly complete: (id: string, completedAt: Date) => Effect.Effect<void, InfraError>;
  }
>() {}

export function completeTodo(id: string) {
  return Effect.gen(function* () {
    const repo = yield* CompleteTodoRepository;
    yield* repo.findById(id);
    const clock = yield* AppClock;
    const now = yield* clock.now();
    yield* repo.complete(id, now);
  });
}
