import { Layer } from "effect";
import { HttpMiddleware, HttpRouter, HttpServer } from "@effect/platform";
import { BunHttpServer, BunRuntime } from "@effect/platform-bun";
import { createTodoRouter } from "./src/todos/create/http";
import { SqliteCreateTodoRepositoryLayer } from "./src/todos/create/sqlite";
import { completeTodoRouter } from "./src/todos/complete/http";
import { SqliteCompleteTodoRepositoryLayer } from "./src/todos/complete/sqlite";
import { deleteTodoRouter } from "./src/todos/delete/http";
import { SqliteDeleteTodoRepositoryLayer } from "./src/todos/delete/sqlite";
import { editTodoRouter } from "./src/todos/edit/http";
import { SqliteEditTodoRepositoryLayer } from "./src/todos/edit/sqlite";
import { listTodosRouter } from "./src/todos/list/http";
import { SqliteListTodosRepositoryLayer } from "./src/todos/list/sqlite";
import { CryptoIdGeneratorLayer } from "./src/todos/shared";
import { AppClockLive } from "./src/todos/clock";
import { SqliteDBLayer } from "./src/todos/sqlite";

const port = Number(process.env.PORT ?? 3000);
const dbPath = process.env.TODO_DB_PATH ?? "todos.db";
const dbLayer = SqliteDBLayer(dbPath);

const appLayer = Layer.mergeAll(
  SqliteCreateTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
  SqliteCompleteTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
  SqliteDeleteTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
  SqliteEditTodoRepositoryLayer.pipe(Layer.provide(dbLayer)),
  SqliteListTodosRepositoryLayer.pipe(Layer.provide(dbLayer)),
  CryptoIdGeneratorLayer,
  AppClockLive,
);

const router = HttpRouter.empty.pipe(
  HttpRouter.concat(createTodoRouter),
  HttpRouter.concat(completeTodoRouter),
  HttpRouter.concat(deleteTodoRouter),
  HttpRouter.concat(editTodoRouter),
  HttpRouter.concat(listTodosRouter),
);

BunRuntime.runMain(
  HttpServer.serve(router.pipe(HttpMiddleware.cors())).pipe(
    Layer.provide(BunHttpServer.layer({ port })),
    Layer.provide(appLayer),
    Layer.launch,
  ),
);
