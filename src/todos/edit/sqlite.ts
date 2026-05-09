import { Effect, Layer, Schema } from "effect";
import { DB, DataCorruptionError, NoTodoFound, TodoRowSchema, todoFromRow } from "../shared";
import { type EditTodoInput, EditTodoRepository } from "./editTodo";

export const SqliteEditTodoRepositoryLayer: Layer.Layer<EditTodoRepository, never, DB> =
  Layer.effect(
    EditTodoRepository,
    Effect.gen(function* () {
      const db = yield* DB;
      return EditTodoRepository.of({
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
        update: (id: string, patch: EditTodoInput) => {
          const sets: string[] = [];
          const params: unknown[] = [];
          if (patch.title !== undefined) {
            sets.push("title = ?");
            params.push(patch.title);
          }
          if (patch.description !== undefined) {
            sets.push("description = ?");
            params.push(patch.description);
          }
          params.push(id);
          return db.run(`UPDATE todos SET ${sets.join(", ")} WHERE id = ?`, params).pipe(
            Effect.asVoid,
          );
        },
      });
    }),
  );
