import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { DB, InfraError, CryptoIdGeneratorLayer } from "../shared";
import { AppClockLive } from "../clock";
import { CreateTodoRepository, createTodo } from "./createTodo";
import { SqliteCreateTodoRepositoryLayer } from "./sqlite";
import { SqliteDBLayer } from "../sqlite";

const runtimeLayer = Layer.merge(CryptoIdGeneratorLayer, AppClockLive);

function makeLayer() {
  const dbLayer = SqliteDBLayer(":memory:");
  return Layer.merge(
    SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    dbLayer,
  );
}

test("as user, my todo is saved after I create it", async () => {
  const layer = makeLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* createTodo({ title: "Buy groceries", description: "Milk, Bread, Eggs" });
      const db = yield* DB;
      const rows = yield* db.query("SELECT * FROM todos");
      expect(rows).toHaveLength(1);
    }).pipe(Effect.provide(Layer.merge(layer, runtimeLayer))),
  );
});

test("as user, I see an error when the system fails to save my todo", async () => {
  const failLayer = Layer.succeed(CreateTodoRepository, {
    create: () => Effect.fail(new InfraError()),
  });

  const error = await Effect.runPromise(
    Effect.flip(
      createTodo({ title: "Buy groceries", description: "Milk" }).pipe(
        Effect.provide(Layer.merge(failLayer, runtimeLayer)),
      ),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});
