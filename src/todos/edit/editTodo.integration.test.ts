import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { HttpClient, HttpClientRequest, HttpRouter, HttpServer } from "@effect/platform";
import { BunHttpServer } from "@effect/platform-bun";
import { editTodoRouter } from "./http";
import { SqliteEditTodoRepositoryLayer } from "./sqlite";
import { createTodoRouter } from "../create/http";
import { SqliteCreateTodoRepositoryLayer } from "../create/sqlite";
import { FakeIdGeneratorLayer } from "../shared";
import { AppClockLive } from "../clock";
import { SqliteDBLayer } from "../sqlite";

const fakeUuid = "12345678-1234-5678-1234-567812345678";
const nonexistentId = "00000000-0000-0000-0000-000000000000";

test("as a user, my todo title is updated after I send a PATCH request", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* postTodo({ title: "Buy milk", description: "" });
      const response = yield* patchTodo(fakeUuid, { title: "Buy oat milk" });
      expect(response.status).toBe(204);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error when I send a PATCH without any fields", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* postTodo({ title: "Buy milk", description: "" });
      const response = yield* patchTodo(fakeUuid, {});
      expect(response.status).toBe(400);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see a not found error when I patch a todo that does not exist", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* patchTodo(nonexistentId, { title: "New title" });
      expect(response.status).toBe(404);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error when I patch a todo with an invalid id", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* patchTodo("not-a-uuid", { title: "New title" });
      expect(response.status).toBe(400);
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

function patchTodo(id: string, body: unknown) {
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return yield* client.execute(
      HttpClientRequest.patch(`/todos/${id}`).pipe(HttpClientRequest.bodyUnsafeJson(body)),
    );
  });
}

const router = HttpRouter.empty.pipe(
  HttpRouter.concat(createTodoRouter),
  HttpRouter.concat(editTodoRouter),
);

function setupLayer(generate: () => string = () => fakeUuid) {
  const dbLayer = SqliteDBLayer(":memory:");
  const appLayer = Layer.mergeAll(
    SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    SqliteEditTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    FakeIdGeneratorLayer(generate),
    AppClockLive,
  );
  return HttpServer.serve(router).pipe(
    Layer.provide(BunHttpServer.layerTest),
    Layer.provide(appLayer),
    Layer.provideMerge(BunHttpServer.layerTest),
  );
}
