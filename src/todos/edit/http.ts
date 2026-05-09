import {
  HttpRouter,
  HttpServerRequest,
  HttpServerResponse,
} from "@effect/platform";
import { Effect, Schema } from "effect";
import { editTodo } from "./editTodo";

const handler = HttpRouter.schemaPathParams(
  Schema.Struct({ id: Schema.UUID }),
).pipe(
  Effect.flatMap(({ id }) =>
    Effect.gen(function* () {
      const patch = yield* HttpServerRequest.schemaBodyJson(
        Schema.Struct({
          title: Schema.optional(Schema.String),
          description: Schema.optional(Schema.String),
        }),
      ).pipe(Effect.orElse(() => Effect.succeed({})));
      return yield* editTodo(id, patch);
    }),
  ),
  Effect.matchEffect({
    onFailure: (e) => {
      if (e._tag === "NoFieldsProvided") {
        return HttpServerResponse.json(
          { error: "at least one field required" },
          { status: 400 },
        );
      }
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

export const editTodoRouter = HttpRouter.empty.pipe(
  HttpRouter.patch("/todos/:id", handler),
);
