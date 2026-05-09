import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { NoTodoFound } from "./createTodo";
import { DeleteTodoRepository, deleteTodo } from "./deleteTodo";

test("as a user, I want to delete a todo, so that I can remove it permanently", async () => {
  let deleted = false;
  const repo = Layer.succeed(DeleteTodoRepository, {
    deleteById: (_id) => {
      deleted = true;
      return Effect.void;
    },
  });

  await Effect.runPromise(deleteTodo("1").pipe(Effect.provide(repo)));

  expect(deleted).toBe(true);
});

test("as a user, I see an error when I try to delete a todo that doesn't exist, so that I know I used the wrong ID", async () => {
  const repo = Layer.succeed(DeleteTodoRepository, {
    deleteById: (_id) => Effect.fail(new NoTodoFound()),
  });

  const error = await Effect.runPromise(
    Effect.flip(deleteTodo("nonexistent").pipe(Effect.provide(repo))),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});
