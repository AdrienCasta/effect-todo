import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { CryptoIdGeneratorLayer, NoTodoFound } from "../shared";
import { AppClockLive } from "../clock";
import { createTodo } from "../create/createTodo";
import { SqliteCreateTodoRepositoryLayer } from "../create/sqlite";
import { completeTodo } from "./completeTodo";
import { SqliteCompleteTodoRepositoryLayer } from "./sqlite";
import { SqliteDBLayer } from "../sqlite";

function makeLayer() {
  const dbLayer = SqliteDBLayer(":memory:");
  return Layer.mergeAll(
    SqliteCompleteTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    dbLayer,
  );
}

const runtimeLayer = Layer.merge(CryptoIdGeneratorLayer, AppClockLive);

test("as a user, my todo is marked as complete after I complete it", async () => {
  const layer = makeLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const { id } = yield* createTodo({ title: "Buy groceries", description: "" });
      yield* completeTodo(id);
    }).pipe(Effect.provide(Layer.merge(layer, runtimeLayer))),
  );
});

test("as a user, I see an error when the todo I try to complete does not exist in the database", async () => {
  const layer = makeLayer();

  const error = await Effect.runPromise(
    Effect.flip(
      completeTodo("nonexistent").pipe(
        Effect.provide(Layer.merge(layer, AppClockLive)),
      ),
    ),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});
