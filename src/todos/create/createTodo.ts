import { Context, Effect, Schema } from "effect";
import { type CreatedTodo, InfraError, IdGenerator, NewTodoSchema, TodoParseError } from "../shared";
import { AppClock } from "../clock";

export class CreateTodoRepository extends Context.Tag("CreateTodoRepository")<
  CreateTodoRepository,
  {
    readonly create: (todo: CreatedTodo) => Effect.Effect<void, InfraError>;
  }
>() {}

export function createTodo(rawInput: unknown) {
  return Effect.gen(function* () {
    const { generate } = yield* IdGenerator;
    const { now } = yield* AppClock;
    const todoRepository = yield* CreateTodoRepository;

    const id = generate();
    const dateCreated = yield* now();

    return yield* Schema.decodeUnknown(NewTodoSchema)(rawInput).pipe(
      Effect.mapError((cause) => new TodoParseError({ cause })),
      Effect.flatMap((newTodo) =>
        todoRepository.create({ ...newTodo, id, dateCreated, completedAt: null }),
      ),
      Effect.map(() => ({ id })),
    );
  });
}
