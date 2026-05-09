import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import { type Todo, InfraError } from "./createTodo";
import { ListTodosRepository, listTodos } from "./listTodos";

class SqliteListTodosRepository {
  db: Database;

  constructor() {
    this.db = new Database(":memory:");
    this.db.run(`CREATE TABLE todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL,
      completedAt TEXT
    )`);
  }

  seed(todos: Pick<Todo, "title" | "description">[]) {
    for (const todo of todos) {
      this.db.run(
        "INSERT INTO todos (id, title, description, dateCreated, completedAt) VALUES (?, ?, ?, ?, ?)",
        [crypto.randomUUID(), todo.title, todo.description, new Date().toISOString(), null],
      );
    }
  }

  list(): Effect.Effect<Todo[], InfraError> {
    return Effect.try({
      try: () => {
        const rows = this.db
          .query<{ id: string; title: string; description: string; dateCreated: string; completedAt: string | null }, []>(
            "SELECT * FROM todos",
          )
          .all();
        return rows.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          dateCreated: new Date(row.dateCreated),
          completedAt: row.completedAt ? new Date(row.completedAt) : null,
        }));
      },
      catch: () => new InfraError(),
    });
  }
}

test("as a user, I want to see my todos persisted across calls", async () => {
  const repository = new SqliteListTodosRepository();
  repository.seed([
    { title: "Buy groceries", description: "Milk and eggs" },
    { title: "Call dentist", description: "" },
  ]);

  const todos = await Effect.runPromise(
    Effect.provideService(listTodos(), ListTodosRepository, repository),
  );

  const [first, second] = todos;
  expect(todos).toHaveLength(2);
  expect(first?.title).toBe("Buy groceries");
  expect(second?.title).toBe("Call dentist");
});

test("as a user, I see an empty list when no todos have been saved", async () => {
  const repository = new SqliteListTodosRepository();

  const todos = await Effect.runPromise(
    Effect.provideService(listTodos(), ListTodosRepository, repository),
  );

  expect(todos).toHaveLength(0);
});
