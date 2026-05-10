import { HttpRouter, HttpServerResponse } from "@effect/platform";
import { Effect, Schema } from "effect";
import { completeTodo } from "./completeTodo";

const handler = HttpRouter.schemaPathParams(
  Schema.Struct({ id: Schema.UUID }),
).pipe(
  Effect.flatMap(({ id }) => completeTodo(id)),
  Effect.matchEffect({
    onFailure: (e) => {
      if (e._tag === "NoTodoFound") {
        return HttpServerResponse.json({ error: "not found" }, { status: 404 });
      }
      if (e._tag === "TodoAlreadyCompleted") {
        return HttpServerResponse.json(
          { error: "todo already completed" },
          { status: 409 },
        );
      }
      if (e._tag === "ParseError") {
        return HttpServerResponse.json(
          { error: "invalid id" },
          { status: 400 },
        );
      }
      return HttpServerResponse.json(
        { error: "internal server error" },
        { status: 500 },
      );
    },
    onSuccess: () => HttpServerResponse.empty({ status: 204 }),
  }),
);

export const completeTodoRouter = HttpRouter.empty.pipe(
  HttpRouter.post("/todos/:id/complete", handler),
);
