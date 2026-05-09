import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { DB, NoTodoFound } from "../shared";
import { deleteTodo } from "./deleteTodo";
import { SqliteDeleteTodoRepositoryLayer } from "./sqlite";
import { SqliteDBLayer } from "../sqlite";

function makeLayer() {
  const dbLayer = SqliteDBLayer(":memory:");
  return Layer.merge(
    SqliteDeleteTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    dbLayer,
  );
}

test("as a user, my todo is removed from the database after I delete it", async () => {
  const layer = makeLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const db = yield* DB;
      yield* db.run(
        "INSERT INTO todos (id, title, description, dateCreated, completedAt) VALUES (?, ?, ?, ?, ?)",
        ["1", "Buy groceries", "", new Date().toISOString(), null],
      );
      yield* deleteTodo("1");
      const rows = yield* db.query("SELECT id FROM todos WHERE id = ?", ["1"]);
      expect(rows).toHaveLength(0);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error when the todo I try to delete does not exist in the database", async () => {
  const layer = makeLayer();

  const error = await Effect.runPromise(
    Effect.flip(deleteTodo("nonexistent").pipe(Effect.provide(layer))),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});
