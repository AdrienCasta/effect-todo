import { parseArgs } from "node:util";
import { Effect, Layer } from "effect";
import {
  type NewTodo,
  TodoParseError,
  CryptoIdGeneratorLayer,
} from "./src/todos/shared";
import { createTodo } from "./src/todos/create/createTodo";
import { SqliteCreateTodoRepositoryLayer } from "./src/todos/create/sqlite";
import { listTodos } from "./src/todos/list/listTodos";
import { SqliteListTodosRepositoryLayer } from "./src/todos/list/sqlite";
import { AppClockLive } from "./src/todos/clock";
import { completeTodo } from "./src/todos/complete/completeTodo";
import { SqliteCompleteTodoRepositoryLayer } from "./src/todos/complete/sqlite";
import { deleteTodo } from "./src/todos/delete/deleteTodo";
import { SqliteDeleteTodoRepositoryLayer } from "./src/todos/delete/sqlite";
import { editTodo } from "./src/todos/edit/editTodo";
import { SqliteEditTodoRepositoryLayer } from "./src/todos/edit/sqlite";
import { SqliteDBLayer } from "./src/todos/sqlite";

const dbPath = process.env.TODO_DB_PATH ?? "todos.db";
const dbLayer = SqliteDBLayer(dbPath);

if (Bun.argv[2] === "edit") {
  const id = Bun.argv[3];
  if (!id) {
    console.error("Error: id is required");
    process.exit(1);
  }

  const { values } = parseArgs({
    args: Bun.argv.slice(4),
    options: {
      title: { type: "string" },
      description: { type: "string" },
    },
  });

  const program = editTodo(id, { title: values.title, description: values.description }).pipe(
    Effect.catchTag("NoFieldsProvided", () =>
      Effect.sync(() => {
        console.error("Error: at least one of --title or --description is required");
        process.exit(1);
      }),
    ),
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
      SqliteEditTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    ),
  );

  Effect.runPromise(program)
    .then(() => {
      console.log(`Todo updated: ${id}`);
    })
    .catch(() => {
      console.error("Error: failed to update todo");
      process.exit(1);
    });
} else if (Bun.argv[2] === "delete") {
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
    Effect.provide(
      SqliteDeleteTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    ),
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
        SqliteCompleteTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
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
    Effect.provide(
      SqliteListTodosRepositoryLayer.pipe(Layer.provide(dbLayer)),
    ),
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
      Layer.mergeAll(
        SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
        CryptoIdGeneratorLayer,
        AppClockLive,
      ),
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
