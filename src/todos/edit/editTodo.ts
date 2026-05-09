import { Context, Data, Effect } from "effect";
import { type Todo, DataCorruptionError, InfraError, NoTodoFound, TodoAlreadyCompleted } from "../shared";

export class NoFieldsProvided extends Data.TaggedError("NoFieldsProvided")<{}> {}

export type EditTodoInput = { title?: string; description?: string };

export class EditTodoRepository extends Context.Tag("EditTodoRepository")<
  EditTodoRepository,
  {
    readonly findById: (id: string) => Effect.Effect<Todo, NoTodoFound | InfraError | DataCorruptionError>;
    readonly update: (id: string, patch: EditTodoInput) => Effect.Effect<void, InfraError>;
  }
>() {}

export function editTodo(id: string, input: EditTodoInput) {
  return Effect.gen(function* () {
    if (input.title === undefined && input.description === undefined) {
      return yield* new NoFieldsProvided();
    }
    const repo = yield* EditTodoRepository;
    const todo = yield* repo.findById(id);
    if (todo.completedAt !== null) return yield* new TodoAlreadyCompleted();
    yield* repo.update(id, input);
  });
}
