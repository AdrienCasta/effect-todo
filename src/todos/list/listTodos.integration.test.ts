import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { CryptoIdGeneratorLayer, DataCorruptionError, DB } from "../shared";
import { AppClockLive } from "../clock";
import { createTodo } from "../create/createTodo";
import { SqliteCreateTodoRepositoryLayer } from "../create/sqlite";
import { listTodos } from "./listTodos";
import { SqliteListTodosRepositoryLayer } from "./sqlite";
import { SqliteDBLayer } from "../sqlite";

function makeLayer() {
  const dbLayer = SqliteDBLayer(":memory:");
  return Layer.mergeAll(
    SqliteListTodosRepositoryLayer.pipe(Layer.provide(dbLayer)),
    SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    dbLayer,
  );
}

test("as a user, I want to see my todos persisted across calls", async () => {
  const layer = makeLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* createTodo({
        title: "Buy groceries",
        description: "Milk and eggs",
      });
      yield* createTodo({ title: "Call dentist", description: "" });
      const todos = yield* listTodos();
      const [first, second] = todos;
      expect(todos).toHaveLength(2);
      expect(first?.title).toBe("Buy groceries");
      expect(second?.title).toBe("Call dentist");
    }).pipe(
      Effect.provide(
        Layer.merge(layer, Layer.merge(CryptoIdGeneratorLayer, AppClockLive)),
      ),
    ),
  );
});

test("as a user, I see an empty list when no todos have been saved", async () => {
  const layer = makeLayer();

  const todos = await Effect.runPromise(
    listTodos().pipe(Effect.provide(layer)),
  );
  expect(todos).toHaveLength(0);
});

test("as a user, I see a data corruption error when the database contains a todo with an invalid title", async () => {
  const layer = makeLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const db = yield* DB;
      yield* db.run(
        "INSERT INTO todos (id, title, description, dateCreated, completedAt) VALUES (?, ?, ?, ?, NULL)",
        ["corrupt-id", "   ", "some description", new Date().toISOString()],
      );
      const error = yield* Effect.flip(listTodos());
      expect(error).toBeInstanceOf(DataCorruptionError);
    }).pipe(Effect.provide(layer)),
  );
});
