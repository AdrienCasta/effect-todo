import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import { type Todo, InfraError, NoTodoFound } from "./createTodo";
import { AppClockLive } from "./clock";
import { CompleteTodoRepository, completeTodo } from "./completeTodo";

class SqliteCompleteTodoRepository {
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

  findById(id: string): Effect.Effect<Todo, NoTodoFound | InfraError> {
    return Effect.try({
      try: () =>
        this.db
          .query<
            { id: string; title: string; description: string; dateCreated: string; completedAt: string | null },
            [string]
          >("SELECT * FROM todos WHERE id = ?")
          .get(id),
      catch: () => new InfraError(),
    }).pipe(
      Effect.flatMap((row) =>
        row
          ? Effect.succeed({
              id: row.id,
              title: row.title,
              description: row.description,
              dateCreated: new Date(row.dateCreated),
              completedAt: row.completedAt ? new Date(row.completedAt) : null,
            })
          : Effect.fail(new NoTodoFound()),
      ),
    );
  }

  complete(id: string, completedAt: Date): Effect.Effect<void, InfraError> {
    return Effect.try({
      try: () => {
        this.db.run("UPDATE todos SET completedAt = ? WHERE id = ?", [completedAt.toISOString(), id]);
      },
      catch: () => new InfraError(),
    });
  }
}

test("as a user, my todo is marked as complete after I complete it", async () => {
  const repo = new SqliteCompleteTodoRepository();
  repo.seed({ id: "1", title: "Buy groceries", description: "", dateCreated: new Date() });

  await Effect.runPromise(
    completeTodo("1").pipe(
      Effect.provideService(CompleteTodoRepository, repo),
      Effect.provide(AppClockLive),
    ),
  );

  const todo = await Effect.runPromise(Effect.orDie(repo.findById("1")));
  expect(todo.completedAt).toBeInstanceOf(Date);
});

test("as a user, I see an error when the todo I try to complete does not exist in the database", async () => {
  const repo = new SqliteCompleteTodoRepository();

  const error = await Effect.runPromise(
    Effect.flip(
      completeTodo("nonexistent").pipe(
        Effect.provideService(CompleteTodoRepository, repo),
        Effect.provide(AppClockLive),
      ),
    ),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});
