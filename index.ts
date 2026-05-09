import { parseArgs } from "node:util";
import { Database } from "bun:sqlite";
import { Effect, Layer } from "effect";
import {
  type NewTodo,
  type Todo,
  type CreatedTodo,
  InfraError,
  NoTodoFound,
  TodoAlreadyCompleted,
  TodoParseError,
  CryptoIdGeneratorLayer,
} from "./src/todos/shared";
import { CreateTodoRepository, createTodo } from "./src/todos/create/createTodo";
import { ListTodosRepository, listTodos } from "./src/todos/list/listTodos";
import { AppClockLive } from "./src/todos/clock";
import { CompleteTodoRepository, completeTodo } from "./src/todos/complete/completeTodo";
import { DeleteTodoRepository, deleteTodo } from "./src/todos/delete/deleteTodo";

const dbPath = process.env.TODO_DB_PATH ?? "todos.db";

const SqliteCreateTodoRepositoryLayer = (path: string) => {
  const db = new Database(path);
  db.run(`CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    dateCreated TEXT NOT NULL,
    completedAt TEXT
  )`);
  try { db.run("ALTER TABLE todos ADD COLUMN completedAt TEXT"); } catch (_) {}
  return Layer.succeed(CreateTodoRepository, {
    create: (todo: CreatedTodo) =>
      Effect.try({
        try: () => {
          db.run(
            "INSERT INTO todos (id, title, description, dateCreated) VALUES (?, ?, ?, ?)",
            [todo.id, todo.title, todo.description, todo.dateCreated.toISOString()],
          );
        },
        catch: () => new InfraError(),
      }),
  });
};

class SqliteListTodosRepository {
  private db: Database;

  constructor(path: string) {
    this.db = new Database(path);
    this.db.run(`CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL,
      completedAt TEXT
    )`);
    try { this.db.run("ALTER TABLE todos ADD COLUMN completedAt TEXT"); } catch (_) {}
  }

  list(): Effect.Effect<Todo[], InfraError, never> {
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

class SqliteCompleteTodoRepository {
  private db: Database;

  constructor(path: string) {
    this.db = new Database(path);
    this.db.run(`CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL,
      completedAt TEXT
    )`);
    try { this.db.run("ALTER TABLE todos ADD COLUMN completedAt TEXT"); } catch (_) {}
  }

  findById(id: string): Effect.Effect<Todo, NoTodoFound | InfraError> {
    return Effect.try({
      try: () =>
        this.db
          .query<{ id: string; title: string; description: string; dateCreated: string; completedAt: string | null }, [string]>(
            "SELECT * FROM todos WHERE id = ?",
          )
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

class SqliteDeleteTodoRepository {
  private db: Database;

  constructor(path: string) {
    this.db = new Database(path);
    this.db.run(`CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL,
      completedAt TEXT
    )`);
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

if (Bun.argv[2] === "delete") {
  const id = Bun.argv[3];
  if (!id) {
    console.error("Error: id is required");
    process.exit(1);
  }

  const program = deleteTodo(id).pipe(
    Effect.catchTag("NoTodoFound", () =>
      Effect.sync(() => {
        console.error("Error: todo not found");
        process.exit(1);
      }),
    ),
    Effect.provide(Layer.succeed(DeleteTodoRepository, new SqliteDeleteTodoRepository(dbPath))),
  );

  Effect.runPromise(program)
    .then(() => {
      console.log(`Todo deleted: ${id}`);
    })
    .catch(() => {
      console.error("Error: failed to delete todo");
      process.exit(1);
    });
} else if (Bun.argv[2] === "complete") {
  const id = Bun.argv[3];
  if (!id) {
    console.error("Error: id is required");
    process.exit(1);
  }

  const program = completeTodo(id).pipe(
    Effect.catchTag("NoTodoFound", () =>
      Effect.sync(() => {
        console.error("Error: todo not found");
        process.exit(1);
      }),
    ),
    Effect.catchTag("TodoAlreadyCompleted", () =>
      Effect.sync(() => {
        console.error("Error: todo already completed");
        process.exit(1);
      }),
    ),
    Effect.provide(
      Layer.merge(
        Layer.succeed(CompleteTodoRepository, new SqliteCompleteTodoRepository(dbPath)),
        AppClockLive,
      ),
    ),
  );

  Effect.runPromise(program)
    .then(() => {
      console.log(`Todo completed: ${id}`);
    })
    .catch(() => {
      console.error("Error: failed to complete todo");
      process.exit(1);
    });
} else if (Bun.argv[2] === "list") {
  const program = listTodos().pipe(
    Effect.provide(Layer.succeed(ListTodosRepository, new SqliteListTodosRepository(dbPath))),
  );

  Effect.runPromise(program)
    .then((todos) => {
      if (todos.length === 0) {
        console.log("No todos yet.");
      } else {
        for (const todo of todos) {
          console.log(`${todo.id}: ${todo.title}`);
        }
      }
    })
    .catch(() => {
      console.error("Error: failed to list todos");
      process.exit(1);
    });
} else {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      title: { type: "string" },
      description: { type: "string", default: "" },
    },
  });

  if (!values.title) {
    console.error("Error: --title is required");
    process.exit(1);
  }

  const program = createTodo({ title: values.title, description: values.description }).pipe(
    Effect.provide(
      Layer.mergeAll(SqliteCreateTodoRepositoryLayer(dbPath), CryptoIdGeneratorLayer, AppClockLive),
    ),
  );

  Effect.runPromise(program)
    .then(({ id }) => {
      console.log(`Todo created: ${values.title} (id: ${id})`);
    })
    .catch((err) => {
      if (err instanceof TodoParseError) {
        console.error("Error: invalid todo data");
      } else {
        console.error("Error: failed to save todo");
      }
      process.exit(1);
    });
}
