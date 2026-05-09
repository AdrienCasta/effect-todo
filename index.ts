import { parseArgs } from "node:util";
import { Database } from "bun:sqlite";
import { Effect, Layer } from "effect";
import {
  type NewTodo,
  type Todo,
  InfraError,
  TodoParseError,
  CryptoIdGenerator,
  CreateTodoRepository,
  createTodo,
} from "./src/todos/createTodo";
import { ListTodosRepository, listTodos } from "./src/todos/listTodos";

const dbPath = process.env.TODO_DB_PATH ?? "todos.db";

class SqliteCreateTodoRepository {
  private db: Database;

  constructor(path: string, private generate: () => string) {
    this.db = new Database(path);
    this.db.run(`CREATE TABLE IF NOT EXISTS todos (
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

class SqliteListTodosRepository {
  private db: Database;

  constructor(path: string) {
    this.db = new Database(path);
    this.db.run(`CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL
    )`);
  }

  list(): Effect.Effect<Todo[], InfraError, never> {
    return Effect.try({
      try: () =>
        this.db.query("SELECT * FROM todos").all() as Todo[],
      catch: () => new InfraError(),
    });
  }
}

if (Bun.argv[2] === "list") {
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
      Layer.succeed(CreateTodoRepository, new SqliteCreateTodoRepository(dbPath, CryptoIdGenerator.generate)),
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
