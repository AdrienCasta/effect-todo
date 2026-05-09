import { Effect, Layer, Schema } from "effect";
import {
  DB,
  DataCorruptionError,
  NoTodoFound,
  TodoRowSchema,
  todoFromRow,
} from "../shared";
import { CompleteTodoRepository } from "./completeTodo";

export const SqliteCompleteTodoRepositoryLayer: Layer.Layer<
  CompleteTodoRepository,
  never,
  DB
> = Layer.effect(
  CompleteTodoRepository,
  Effect.gen(function* () {
    const db = yield* DB;
    return CompleteTodoRepository.of({
      findById: (id: string) =>
        Effect.gen(function* () {
          const rows = yield* db.query<Record<string, unknown>>("SELECT * FROM todos WHERE id = ?", [id]);
          const row = rows[0];
          if (!row) return yield* Effect.fail(new NoTodoFound());
          return yield* Schema.decodeUnknown(TodoRowSchema)(row).pipe(
            Effect.map(todoFromRow),
            Effect.mapError((cause) => new DataCorruptionError({ cause })),
          );
        }),
      complete: (id: string, completedAt: Date) =>
        db
          .run("UPDATE todos SET completedAt = ? WHERE id = ?", [
            completedAt.toISOString(),
            id,
          ])
          .pipe(Effect.asVoid),
    });
  }),
);
