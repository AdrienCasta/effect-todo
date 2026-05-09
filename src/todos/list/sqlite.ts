import { Effect, Layer } from "effect";
import { type Todo, DB } from "../shared";
import { ListTodosRepository } from "./listTodos";

type TodoRow = {
  id: string;
  title: string;
  description: string;
  dateCreated: string;
  completedAt: string | null;
};

export const SqliteListTodosRepositoryLayer: Layer.Layer<ListTodosRepository, never, DB> =
  Layer.effect(
    ListTodosRepository,
    Effect.gen(function* () {
      const db = yield* DB;
      return ListTodosRepository.of({
        list: () =>
          db.query<TodoRow>("SELECT * FROM todos").pipe(
            Effect.map((rows) =>
              rows.map(
                (row): Todo => ({
                  id: row.id,
                  title: row.title,
                  description: row.description,
                  dateCreated: new Date(row.dateCreated),
                  completedAt: row.completedAt ? new Date(row.completedAt) : null,
                }),
              ),
            ),
          ),
      });
    }),
  );
