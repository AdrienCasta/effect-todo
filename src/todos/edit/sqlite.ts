import { Effect, Layer } from "effect";
import { type Todo, DB, NoTodoFound } from "../shared";
import { type EditTodoInput, EditTodoRepository } from "./editTodo";

type TodoRow = {
  id: string;
  title: string;
  description: string;
  dateCreated: string;
  completedAt: string | null;
};

export const SqliteEditTodoRepositoryLayer: Layer.Layer<EditTodoRepository, never, DB> =
  Layer.effect(
    EditTodoRepository,
    Effect.gen(function* () {
      const db = yield* DB;
      return EditTodoRepository.of({
        findById: (id: string) =>
          db.query<TodoRow>("SELECT * FROM todos WHERE id = ?", [id]).pipe(
            Effect.flatMap(([row]) =>
              row
                ? Effect.succeed<Todo>({
                    id: row.id,
                    title: row.title,
                    description: row.description,
                    dateCreated: new Date(row.dateCreated),
                    completedAt: row.completedAt ? new Date(row.completedAt) : null,
                  })
                : Effect.fail(new NoTodoFound()),
            ),
          ),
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
