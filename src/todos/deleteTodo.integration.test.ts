import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import { type Todo, InfraError, NoTodoFound } from "./createTodo";
import { DeleteTodoRepository, deleteTodo } from "./deleteTodo";

class SqliteDeleteTodoRepository {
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

  seed(todo: Omit<Todo, "completedAt">) {
    this.db.run(
      "INSERT INTO todos (id, title, description, dateCreated, completedAt) VALUES (?, ?, ?, ?, ?)",
      [todo.id, todo.title, todo.description, todo.dateCreated.toISOString(), null],
    );
  }

  exists(id: string): boolean {
    return !!this.db.query("SELECT 1 FROM todos WHERE id = ?").get(id);
  }

  deleteById(id: string): Effect.Effect<void, NoTodoFound | InfraError> {
    return Effect.try({
      try: () => {
        const result = this.db.run("DELETE FROM todos WHERE id = ?", [id]);
        if (result.changes === 0) throw new NoTodoFound();
      },
      catch: (e) => (e instanceof NoTodoFound ? e : new InfraError()),
    });
  }
}

test("as a user, my todo is removed from the database after I delete it", async () => {
  const repo = new SqliteDeleteTodoRepository();
  repo.seed({ id: "1", title: "Buy groceries", description: "", dateCreated: new Date() });

  await Effect.runPromise(
    deleteTodo("1").pipe(Effect.provideService(DeleteTodoRepository, repo)),
  );

  expect(repo.exists("1")).toBe(false);
});

test("as a user, I see an error when the todo I try to delete does not exist in the database", async () => {
  const repo = new SqliteDeleteTodoRepository();

  const error = await Effect.runPromise(
    Effect.flip(
      deleteTodo("nonexistent").pipe(Effect.provideService(DeleteTodoRepository, repo)),
    ),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});
