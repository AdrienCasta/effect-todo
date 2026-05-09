import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import {
  HttpClient,
  HttpClientRequest,
  HttpRouter,
  HttpServer,
} from "@effect/platform";
import { BunHttpServer } from "@effect/platform-bun";
import { completeTodoRouter } from "./http";
import { SqliteCompleteTodoRepositoryLayer } from "./sqlite";
import { createTodoRouter } from "../create/http";
import { SqliteCreateTodoRepositoryLayer } from "../create/sqlite";
import { FakeIdGeneratorLayer } from "../shared";
import { AppClockLive } from "../clock";
import { SqliteDBLayer } from "../sqlite";

const fakeUuid = "12345678-1234-5678-1234-567812345678";
const nonexistentId = "00000000-0000-0000-0000-000000000000";

test("as a user, my todo is marked as complete after I complete it", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* postTodo({ title: "Buy milk", description: "" });
      const response = yield* completeTodo(fakeUuid);
      expect(response.status).toBe(204);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error when I try to complete a todo that does not exist", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* completeTodo(nonexistentId);
      expect(response.status).toBe(404);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error when I try to complete a todo that is already done", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* postTodo({ title: "Buy milk", description: "" });
      yield* completeTodo(fakeUuid);
      const response = yield* completeTodo(fakeUuid);
      expect(response.status).toBe(409);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error when the todo id is not valid", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* completeTodo("not-a-uuid");
      expect(response.status).toBe(400);
    }).pipe(Effect.provide(layer)),
  );
});

function postTodo(body: unknown) {
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return yield* client.execute(
      HttpClientRequest.post("/todos").pipe(
        HttpClientRequest.bodyUnsafeJson(body),
      ),
    );
  });
}

function completeTodo(id: string) {
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return yield* client.execute(
      HttpClientRequest.post(`/todos/${id}/complete`),
    );
  });
}

const router = HttpRouter.empty.pipe(
  HttpRouter.concat(createTodoRouter),
  HttpRouter.concat(completeTodoRouter),
);

function setupLayer(generate: () => string = () => fakeUuid) {
  const dbLayer = SqliteDBLayer(":memory:");
  const appLayer = Layer.mergeAll(
    SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    SqliteCompleteTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    FakeIdGeneratorLayer(generate),
    AppClockLive,
  );
  return HttpServer.serve(router).pipe(
    Layer.provide(BunHttpServer.layerTest),
    Layer.provide(appLayer),
    Layer.provideMerge(BunHttpServer.layerTest),
  );
}
