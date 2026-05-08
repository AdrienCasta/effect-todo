import { Database } from "bun:sqlite";
import { Effect } from "effect";
import { type NewTodo, type TodoRepository, InfraError, createTodo } from "./src/todos/createTodo";

class SqliteTodoRepository implements TodoRepository {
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
        this.db.run(
          "INSERT INTO todos (id, title, description, dateCreated) VALUES (?, ?, ?, ?)",
          [crypto.randomUUID(), newTodo.title, newTodo.description, new Date().toISOString()],
        );
      },
      catch: () => new InfraError(),
    });
  }
}

const todoRepository = new SqliteTodoRepository("todos.db");

const program = createTodo(
  { title: "Buy groceries", description: "Milk, Bread, Eggs, and Butter" },
  { todoRepository },
);

Effect.runPromise(program).then(() => console.log("Todo created."));
