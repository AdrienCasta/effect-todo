import { Context, Data, Effect, Layer, ParseResult, Schema } from "effect";
import { AppClock } from "./clock";

export const NewTodoSchema = Schema.Struct({
  title: Schema.NonEmptyTrimmedString,
  description: Schema.String,
});
export type NewTodo = Schema.Schema.Type<typeof NewTodoSchema>;

export interface Todo extends NewTodo {
  id: string;
  dateCreated: Date;
  completedAt: Date | null;
}

export type CreatedTodo = Todo & { completedAt: null };

export class TodoParseError extends Data.TaggedError("TodoParseError")<{
  cause: ParseResult.ParseError;
}> {}

export class InfraError extends Data.TaggedError("InfraError")<{}> {}

export class NoTodoFound extends Data.TaggedError("NoTodoFound")<{}> {}

export class TodoAlreadyCompleted extends Data.TaggedError("TodoAlreadyCompleted")<{}> {}

export class IdGenerator extends Context.Tag("IdGenerator")<
  IdGenerator,
  { readonly generate: () => string }
>() {}

export const CryptoIdGeneratorLayer = Layer.succeed(
  IdGenerator,
  IdGenerator.of({
    generate: () => crypto.randomUUID(),
  }),
);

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
