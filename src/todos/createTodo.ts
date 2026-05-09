import { Context, Data, Effect, Layer, ParseResult, Schema } from "effect";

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

export class IdGenerator extends Context.Tag("IdGenerator")<
  IdGenerator,
  { readonly generate: () => string }
>() {}

export const CryptoIdGenerator = IdGenerator.of({
  generate: () => crypto.randomUUID(),
});

export const CryptoIdGeneratorLayer = Layer.succeed(IdGenerator, CryptoIdGenerator);

export class CreateTodoRepository extends Context.Tag("CreateTodoRepository")<
  CreateTodoRepository,
  {
    readonly create: (
      newTodo: NewTodo,
    ) => Effect.Effect<{ id: string }, InfraError, never>;
  }
>() {}

export function createTodo(rawInput: unknown) {
  return Effect.gen(function* () {
    const todoRepository = yield* CreateTodoRepository;

    return yield* Schema.decodeUnknown(NewTodoSchema)(rawInput).pipe(
      Effect.mapError((cause) => new TodoParseError({ cause })),
      Effect.flatMap((newTodo) => todoRepository.create(newTodo)),
    );
  });
}
