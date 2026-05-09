import { HttpRouter, HttpServerResponse } from "@effect/platform";
import { Effect, Schema } from "effect";
import { deleteTodo } from "./deleteTodo";

const handler = HttpRouter.schemaPathParams(
  Schema.Struct({ id: Schema.UUID }),
).pipe(
  Effect.flatMap(({ id }) => deleteTodo(id)),
  Effect.matchEffect({
    onFailure: (e) => {
      if (e._tag === "NoTodoFound") {
        return HttpServerResponse.json({ error: "not found" }, { status: 404 });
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

export const deleteTodoRouter = HttpRouter.empty.pipe(
  HttpRouter.del("/todos/:id", handler),
);
