import { Effect, ParseResult, Schema } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "@effect/platform";
import { createTodo } from "./createTodo";

function formatParseErrors(issue: ParseResult.ParseIssue): string[] {
  return ParseResult.ArrayFormatter.formatIssueSync(issue).map(({ path, message }) =>
    path.length > 0 ? `${path.join(".")}: ${message}` : message,
  );
}

const handler = Effect.gen(function* () {
  const rawBody = yield* HttpServerRequest.schemaBodyJson(Schema.Unknown).pipe(
    Effect.orElse(() => Effect.succeed(undefined)),
  );

  const body =
    typeof rawBody === "object" && rawBody !== null
      ? { description: "", ...rawBody as object }
      : rawBody;

  return yield* createTodo(body).pipe(
    Effect.matchEffect({
      onFailure: (e) => {
        if (e._tag === "TodoParseError") {
          return HttpServerResponse.json(
            { errors: formatParseErrors(e.cause.issue) },
            { status: 400 },
          );
        }
        return HttpServerResponse.json({ error: "internal server error" }, { status: 500 });
      },
      onSuccess: ({ id }) => HttpServerResponse.json({ id }, { status: 201 }),
    }),
  );
});

export const createTodoRouter = HttpRouter.empty.pipe(HttpRouter.post("/todos", handler));
