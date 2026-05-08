import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import {
  type NewTodo,
  InfraError,
  TodoRepository,
  createTodo,
} from "./createTodo";

class SqliteTodoRepository {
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
          [
            crypto.randomUUID(),
            newTodo.title,
            newTodo.description,
            new Date().toISOString(),
          ],
        );
      },
      catch: () => new InfraError(),
    });
  }
}

test("as user, my todo is saved after I create it", async () => {
  const todoRepository = new SqliteTodoRepository();
  await Effect.runPromise(
    Effect.provideService(
      createTodo({ title: "Buy groceries", description: "Milk, Bread, Eggs" }),
      TodoRepository,
      todoRepository,
    ),
  );
  const rows = todoRepository.db.query("SELECT * FROM todos").all();
  expect(rows).toHaveLength(1);
});

test("as user, I see an error when the system fails to save my todo", async () => {
  const todoRepository = new SqliteTodoRepository();
  todoRepository.db.close();
  const error = await Effect.runPromise(
    Effect.flip(
      Effect.provideService(
        createTodo({ title: "Buy groceries", description: "Milk" }),
        TodoRepository,
        todoRepository,
      ),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});
