import { Effect, Layer, Schema } from "effect";
import { DB, DataCorruptionError, TodoRowSchema, todoFromRow } from "../shared";
import { ListTodosRepository } from "./listTodos";

export const SqliteListTodosRepositoryLayer: Layer.Layer<
  ListTodosRepository,
  never,
  DB
> = Layer.effect(
  ListTodosRepository,
  Effect.gen(function* () {
    const db = yield* DB;
    return ListTodosRepository.of({
      list: () =>
        db.query<Record<string, unknown>>("SELECT * FROM todos").pipe(
          Effect.flatMap((rows) =>
            Effect.forEach(rows, (row) =>
              Schema.decodeUnknown(TodoRowSchema)(row).pipe(
                Effect.map(todoFromRow),
                Effect.mapError((cause) => new DataCorruptionError({ cause })),
              ),
            ),
          ),
        ),
    });
  }),
);
