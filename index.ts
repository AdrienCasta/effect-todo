import { parseArgs } from "node:util";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import {
  type NewTodo,
  InfraError,
  TodoParseError,
  TodoRepository,
  createTodo,
} from "./src/todos/createTodo";

class SqliteTodoRepository {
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

  create(newTodo: NewTodo) {
    return Effect.try({
      try: () => {
        const id = crypto.randomUUID();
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

const dbPath = process.env.TODO_DB_PATH ?? "todos.db";

const program = Effect.provideService(
  createTodo({ title: values.title, description: values.description }),
  TodoRepository,
  new SqliteTodoRepository(dbPath),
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
