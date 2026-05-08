import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import { type NewTodo, type TodoRepository, InfraError, createTodo } from "./createTodo";

class SqliteTodoRepository implements TodoRepository {
  db: Database;

  constructor() {
    this.db = new Database(":memory:");
    this.db.run(`CREATE TABLE todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL
    )`);
  }

  create(newTodo: NewTodo) {
    return Effect.try({
      try: () => {
        this.db.run(
          "INSERT INTO todos (id, title, description, dateCreated) VALUES (?, ?, ?, ?)",
          [crypto.randomUUID(), newTodo.title, newTodo.description, new Date().toISOString()],
        );
      },
      catch: () => new InfraError(),
    });
  }
}

test("as user, my todo is saved after I create it", async () => {
  const repo = new SqliteTodoRepository();
  await Effect.runPromise(
    createTodo({ title: "Buy groceries", description: "Milk, Bread, Eggs" }, { todoRepository: repo }),
  );
  const rows = repo.db.query("SELECT * FROM todos").all();
  expect(rows).toHaveLength(1);
});

test("as user, I see an error when the system fails to save my todo", async () => {
  const repo = new SqliteTodoRepository();
  repo.db.close();
  const error = await Effect.runPromise(
    Effect.flip(createTodo({ title: "Buy groceries", description: "Milk" }, { todoRepository: repo })),
  );
  expect(error).toBeInstanceOf(InfraError);
});
