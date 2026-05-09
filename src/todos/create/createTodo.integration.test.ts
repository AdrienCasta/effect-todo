import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect, Layer } from "effect";
import { type CreatedTodo, InfraError, CryptoIdGeneratorLayer } from "../shared";
import { AppClockLive } from "../clock";
import { CreateTodoRepository, createTodo } from "./createTodo";

const runtimeLayer = Layer.merge(CryptoIdGeneratorLayer, AppClockLive);

test("as user, my todo is saved after I create it", async () => {
  const { createTodoRepository, db } = setUpCreateTodoRepository();
  await Effect.runPromise(
    createTodo({
      title: "Buy groceries",
      description: "Milk, Bread, Eggs",
    }).pipe(Effect.provide(Layer.merge(createTodoRepository, runtimeLayer))),
  );
  const rows = db.query("SELECT * FROM todos").all();
  expect(rows).toHaveLength(1);
});

test("as user, I see an error when the system fails to save my todo", async () => {
  const { createTodoRepository, db } = setUpCreateTodoRepository();
  db.close();
  const error = await Effect.runPromise(
    Effect.flip(
      createTodo({ title: "Buy groceries", description: "Milk" }).pipe(
        Effect.provide(Layer.merge(createTodoRepository, runtimeLayer)),
      ),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});

function setUpCreateTodoRepository() {
  const db = new Database(":memory:");
  db.run(`CREATE TABLE todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    dateCreated TEXT NOT NULL,
    completedAt TEXT
  )`);
  const createTodoRepository = Layer.succeed(CreateTodoRepository, {
    create: (todo: CreatedTodo) =>
      Effect.try({
        try: () => {
          db.run(
            "INSERT INTO todos (id, title, description, dateCreated) VALUES (?, ?, ?, ?)",
            [
              todo.id,
              todo.title,
              todo.description,
              todo.dateCreated.toISOString(),
            ],
          );
        },
        catch: () => new InfraError(),
      }),
  });
  return { createTodoRepository, db };
}
