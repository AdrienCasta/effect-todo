import { Effect, Layer } from "effect";
import { DB, NoTodoFound } from "../shared";
import { DeleteTodoRepository } from "./deleteTodo";

export const SqliteDeleteTodoRepositoryLayer: Layer.Layer<DeleteTodoRepository, never, DB> =
  Layer.effect(
    DeleteTodoRepository,
    Effect.gen(function* () {
      const db = yield* DB;
      return DeleteTodoRepository.of({
        deleteById: (id: string) =>
          db.run("DELETE FROM todos WHERE id = ?", [id]).pipe(
            Effect.flatMap(({ changes }) =>
              changes === 0 ? Effect.fail(new NoTodoFound()) : Effect.void,
            ),
          ),
      });
    }),
  );
