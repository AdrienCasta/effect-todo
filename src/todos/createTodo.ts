import { Context, Data, Effect, ParseResult, Schema } from "effect";

export const NewTodoSchema = Schema.Struct({
  title: Schema.NonEmptyTrimmedString,
  description: Schema.String,
});
export type NewTodo = Schema.Schema.Type<typeof NewTodoSchema>;

export interface Todo extends NewTodo {
  id: string;
  dateCreated: Date;
}

export class TodoParseError extends Data.TaggedError("TodoParseError")<{
  cause: ParseResult.ParseError;
}> {}

export class InfraError extends Data.TaggedError("InfraError")<{}> {}

export class TodoRepository extends Context.Tag("TodoRepository")<
  TodoRepository,
  {
    readonly create: (
      newTodo: NewTodo,
    ) => Effect.Effect<{ id: string }, InfraError, never>;
  }
>() {}

export function createTodo(rawInput: unknown) {
  return Effect.gen(function* () {
    const todoRepository = yield* TodoRepository;

    return yield* Schema.decodeUnknown(NewTodoSchema)(rawInput).pipe(
      Effect.mapError((cause) => new TodoParseError({ cause })),
      Effect.flatMap((newTodo) => todoRepository.create(newTodo)),
    );
  });
}
