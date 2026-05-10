import { Context, Data, Effect, Layer, ParseResult, Schema } from "effect";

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

export class TodoAlreadyCompleted extends Data.TaggedError(
  "TodoAlreadyCompleted",
)<{}> {}

export class DataCorruptionError extends Data.TaggedError(
  "DataCorruptionError",
)<{
  cause: ParseResult.ParseError;
}> {}

export const TodoRowSchema = Schema.Struct({
  id: Schema.String,
  title: Schema.NonEmptyTrimmedString,
  description: Schema.String,
  dateCreated: Schema.String,
  completedAt: Schema.NullishOr(Schema.String),
});
export type TodoRow = Schema.Schema.Type<typeof TodoRowSchema>;

export function todoFromRow(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    dateCreated: new Date(row.dateCreated),
    completedAt: row.completedAt ? new Date(row.completedAt) : null,
  };
}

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

export const FakeIdGeneratorLayer = (generate: () => string) =>
  Layer.succeed(
    IdGenerator,
    IdGenerator.of({ generate }),
  );

export class DB extends Context.Tag("DB")<
  DB,
  {
    readonly query: <T>(
      sql: string,
      params?: unknown[],
    ) => Effect.Effect<T[], InfraError>;
    readonly run: (
      sql: string,
      params?: unknown[],
    ) => Effect.Effect<{ changes: number }, InfraError>;
  }
>() {}
