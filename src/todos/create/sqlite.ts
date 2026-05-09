import { Effect, Layer } from "effect";
import { type CreatedTodo, DB } from "../shared";
import { CreateTodoRepository } from "./createTodo";

export const SqliteCreateTodoRepositoryLayer: Layer.Layer<CreateTodoRepository, never, DB> =
  Layer.effect(
    CreateTodoRepository,
    Effect.gen(function* () {
      const db = yield* DB;
      return CreateTodoRepository.of({
        create: (todo: CreatedTodo) =>
          Effect.gen(function* () {
            yield* db.run(
              "INSERT INTO todos (id, title, description, dateCreated) VALUES (?, ?, ?, ?)",
              [todo.id, todo.title, todo.description, todo.dateCreated.toISOString()],
            );
          }),
      });
    }),
  );
