import { HttpRouter, HttpServerResponse } from "@effect/platform";
import { Effect } from "effect";
import { listTodos } from "./listTodos";

const handler = listTodos().pipe(
  Effect.matchEffect({
    onFailure: () => HttpServerResponse.json({ error: "internal server error" }, { status: 500 }),
    onSuccess: (todos) => HttpServerResponse.json(todos, { status: 200 }),
  }),
);

export const listTodosRouter = HttpRouter.empty.pipe(
  HttpRouter.get("/todos", handler),
);
