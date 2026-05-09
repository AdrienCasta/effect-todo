import { Effect, Layer } from "effect";
import { type Todo, DB, InfraError, NoTodoFound } from "../shared";
import { CompleteTodoRepository } from "./completeTodo";

type TodoRow = {
  id: string;
  title: string;
  description: string;
  dateCreated: string;
  completedAt: string | null;
};

export const SqliteCompleteTodoRepositoryLayer: Layer.Layer<CompleteTodoRepository, never, DB> =
  Layer.effect(
    CompleteTodoRepository,
    Effect.gen(function* () {
      const db = yield* DB;
      return CompleteTodoRepository.of({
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
        complete: (id: string, completedAt: Date) =>
          Effect.gen(function* () {
            yield* db.run("UPDATE todos SET completedAt = ? WHERE id = ?", [
              completedAt.toISOString(),
              id,
            ]);
          }),
      });
    }),
  );
