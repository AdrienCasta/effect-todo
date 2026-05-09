import { expect, test } from "bun:test";
import { Effect } from "effect";
import { type Todo, NoTodoFound } from "./createTodo";
import { AppClock } from "./clock";
import { CompleteTodoRepository, completeTodo } from "./completeTodo";

const testClock: AppClock["Type"] = { now: () => Effect.succeed(new Date("2024-01-01")) };

test("as a user, I want to mark a todo as complete, so that I can track my progress", async () => {
  const todos = new Map<string, Todo>([
    ["1", { id: "1", title: "Buy groceries", description: "", dateCreated: new Date(0), completedAt: null }],
  ]);

  await Effect.runPromise(
    completeTodo("1").pipe(
      Effect.provideService(CompleteTodoRepository, {
        findById: (id) => {
          const todo = todos.get(id);
          return todo ? Effect.succeed(todo) : Effect.fail(new NoTodoFound());
        },
        complete: (id, completedAt) =>
          Effect.sync(() => {
            const todo = todos.get(id);
            if (todo) todo.completedAt = completedAt;
          }),
      }),
      Effect.provideService(AppClock, testClock),
    ),
  );

  expect(todos.get("1")!.completedAt).toBeInstanceOf(Date);
});

test("as a user, I see an error when I try to complete a todo that doesn't exist, so that I know I used the wrong ID", async () => {
  const error = await Effect.runPromise(
    Effect.flip(
      completeTodo("nonexistent").pipe(
        Effect.provideService(CompleteTodoRepository, {
          findById: (_id) => Effect.fail(new NoTodoFound()),
          complete: (_id, _completedAt) => Effect.void,
        }),
        Effect.provideService(AppClock, testClock),
      ),
    ),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});
