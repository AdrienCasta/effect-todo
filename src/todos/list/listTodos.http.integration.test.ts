import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { HttpClient, HttpClientRequest, HttpRouter, HttpServer } from "@effect/platform";
import { BunHttpServer } from "@effect/platform-bun";
import { listTodosRouter } from "./http";
import { SqliteListTodosRepositoryLayer } from "./sqlite";
import { createTodoRouter } from "../create/http";
import { SqliteCreateTodoRepositoryLayer } from "../create/sqlite";
import { FakeIdGeneratorLayer } from "../shared";
import { AppClockLive } from "../clock";
import { SqliteDBLayer } from "../sqlite";

const fakeUuid = "12345678-1234-5678-1234-567812345678";

test("as a user, I see all my todos when I request the list", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* postTodo({ title: "Buy milk", description: "From the store" });
      const response = yield* getTodos();
      expect(response.status).toBe(200);
      const body = yield* response.json as Effect.Effect<unknown[]>;
      expect(body).toHaveLength(1);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an empty list when no todos have been created", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* getTodos();
      expect(response.status).toBe(200);
      const body = yield* response.json as Effect.Effect<unknown[]>;
      expect(body).toHaveLength(0);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see all todo fields in the response", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* postTodo({ title: "Buy milk", description: "From the store" });
      const response = yield* getTodos();
      const body = yield* response.json as Effect.Effect<Record<string, unknown>[]>;
      const todo = body[0]!;
      expect(todo).toMatchObject({
        id: fakeUuid,
        title: "Buy milk",
        description: "From the store",
      });
      expect(todo.dateCreated).toBeDefined();
      expect(todo.completedAt).toBeNull();
    }).pipe(Effect.provide(layer)),
  );
});

function postTodo(body: unknown) {
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return yield* client.execute(
      HttpClientRequest.post("/todos").pipe(HttpClientRequest.bodyUnsafeJson(body)),
    );
  });
}

function getTodos() {
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return yield* client.execute(HttpClientRequest.get("/todos"));
  });
}

const router = HttpRouter.empty.pipe(
  HttpRouter.concat(createTodoRouter),
  HttpRouter.concat(listTodosRouter),
);

function setupLayer(generate: () => string = () => fakeUuid) {
  const dbLayer = SqliteDBLayer(":memory:");
  const appLayer = Layer.mergeAll(
    SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    SqliteListTodosRepositoryLayer.pipe(Layer.provide(dbLayer)),
    FakeIdGeneratorLayer(generate),
    AppClockLive,
  );
  return HttpServer.serve(router).pipe(
    Layer.provide(appLayer),
    Layer.provideMerge(BunHttpServer.layerTest),
  );
}
