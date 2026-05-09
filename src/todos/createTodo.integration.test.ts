import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect, Layer } from "effect";
import {
  type NewTodo,
  InfraError,
  CreateTodoRepository,
  createTodo,
} from "./createTodo";

class SqliteCreateTodoRepository {
  db: Database;
  constructor(private generate: () => string = () => crypto.randomUUID()) {
    this.db = new Database(":memory:");
    this.db.run(`CREATE TABLE todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL
    )`);
  }

  create(newTodo: NewTodo): Effect.Effect<{ id: string }, InfraError, never> {
    return Effect.try({
      try: () => {
        const id = this.generate();
        this.db.run(
          "INSERT INTO todos (id, title, description, dateCreated) VALUES (?, ?, ?, ?)",
          [id, newTodo.title, newTodo.description, new Date().toISOString()],
        );
        return { id };
      },
      catch: () => new InfraError(),
    });
  }
}

test("as user, my todo is saved after I create it", async () => {
  const repository = new SqliteCreateTodoRepository();
  await Effect.runPromise(
    createTodo({
      title: "Buy groceries",
      description: "Milk, Bread, Eggs",
    }).pipe(Effect.provide(Layer.succeed(CreateTodoRepository, repository))),
  );
  const rows = repository.db.query("SELECT * FROM todos").all();
  expect(rows).toHaveLength(1);
});

test("as user, I see an error when the system fails to save my todo", async () => {
  const repository = new SqliteCreateTodoRepository(() => crypto.randomUUID());
  repository.db.close();
  const error = await Effect.runPromise(
    Effect.flip(
      createTodo({ title: "Buy groceries", description: "Milk" }).pipe(
        Effect.provide(Layer.succeed(CreateTodoRepository, repository)),
      ),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});
