import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { HttpClient, HttpClientRequest, HttpServer } from "@effect/platform";
import { BunHttpServer } from "@effect/platform-bun";
import { createTodoRouter } from "./http";
import { SqliteCreateTodoRepositoryLayer } from "./sqlite";
import { FakeIdGeneratorLayer } from "../shared";
import { AppClockLive } from "../clock";
import { SqliteDBLayer } from "../sqlite";

const fakeUuid = "12345678-1234-5678-1234-567812345678";

test("as a user, I see the new todo's id after I create it", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* postTodos({ title: "Buy milk", description: "" });
      expect(response.status).toBe(201);
      const body = yield* response.json;
      expect(body).toMatchObject({ id: fakeUuid });
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error explaining what went wrong when I omit the title", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* postTodos({});
      expect(response.status).toBe(400);
      const body = yield* response.json as Effect.Effect<{ errors: string[] }>;
      expect(body.errors).toEqual(
        expect.arrayContaining([expect.stringContaining("title")]),
      );
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I see an error explaining what went wrong when I submit a blank title", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* postTodos({ title: "   ", description: "" });
      expect(response.status).toBe(400);
      const body = yield* response.json as Effect.Effect<{ errors: string[] }>;
      expect(body.errors.length).toBeGreaterThan(0);
    }).pipe(Effect.provide(layer)),
  );
});

test("as a user, I can create a todo without a description", async () => {
  const layer = setupLayer();

  await Effect.runPromise(
    Effect.gen(function* () {
      const response = yield* postTodos({ title: "Plain todo" });
      expect(response.status).toBe(201);
      const body = yield* response.json;
      expect(body).toMatchObject({ id: fakeUuid });
    }).pipe(Effect.provide(layer)),
  );
});

function setupLayer(generate: () => string = () => fakeUuid) {
  const dbLayer = SqliteDBLayer(":memory:");
  const appLayer = Layer.mergeAll(
    SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
    FakeIdGeneratorLayer(generate),
    AppClockLive,
  );
  return HttpServer.serve(createTodoRouter).pipe(
    Layer.provide(BunHttpServer.layerTest),
    Layer.provide(appLayer),
    Layer.provideMerge(BunHttpServer.layerTest),
  );
}

function postTodos(body: unknown) {
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return yield* client.execute(
      HttpClientRequest.post("/todos").pipe(
        HttpClientRequest.bodyUnsafeJson(body),
      ),
    );
  });
}
