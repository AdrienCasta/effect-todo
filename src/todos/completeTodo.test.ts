import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { type Todo, NoTodoFound, TodoAlreadyCompleted } from "./createTodo";
import { AppClockLive } from "./clock";
import { CompleteTodoRepository, completeTodo } from "./completeTodo";

test("as a user, I want to mark a todo as complete, so that I can track my progress", async () => {
  const { completeTodoRepository, todo } =
    whenMarkingAnAlreadyCompletedTodoAsComplete();

  await Effect.runPromise(
    completeTodo(todo.id).pipe(
      Effect.provide(Layer.merge(completeTodoRepository, AppClockLive)),
    ),
  );

  expect(todo.completedAt).toBeInstanceOf(Date);
});

test("as a user, I see an error when I try to complete a todo that is already done, so that I know it was already completed", async () => {
  const { completeTodoRepository, completedTodo } =
    whenAttemptingToCompleteAnAlreadyCompletedTodo();
  const error = await Effect.runPromise(
    Effect.flip(
      completeTodo(completedTodo.id).pipe(
        Effect.provide(Layer.merge(completeTodoRepository, AppClockLive)),
      ),
    ),
  );

  expect(error).toBeInstanceOf(TodoAlreadyCompleted);
});

test("as a user, I see an error when I try to complete a todo that doesn't exist, so that I know I used the wrong ID", async () => {
  const completeTodoRepository = whenAttemptingToCompleteAnUnexistingTodo();
  const error = await Effect.runPromise(
    Effect.flip(
      completeTodo("nonexistent").pipe(
        Effect.provide(Layer.merge(completeTodoRepository, AppClockLive)),
      ),
    ),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});

function whenMarkingAnAlreadyCompletedTodoAsComplete() {
  const todo: Todo = {
    id: "1",
    title: "Buy groceries",
    description: "",
    dateCreated: new Date(0),
    completedAt: null,
  };
  const completeTodoRepository = Layer.succeed(CompleteTodoRepository, {
    findById: (_id) => Effect.succeed(todo),
    complete: () => {
      todo.completedAt = new Date();
      return Effect.void;
    },
  });
  return { completeTodoRepository, todo };
}

function whenAttemptingToCompleteAnAlreadyCompletedTodo() {
  const completedTodo: Todo = {
    id: "1",
    title: "Buy groceries",
    description: "",
    dateCreated: new Date(0),
    completedAt: new Date("2024-01-01"),
  };
  const completeTodoRepository = Layer.succeed(CompleteTodoRepository, {
    findById: (_id) => Effect.succeed(completedTodo),
    complete: () => Effect.void,
  });
  return { completeTodoRepository, completedTodo };
}

function whenAttemptingToCompleteAnUnexistingTodo() {
  return Layer.succeed(CompleteTodoRepository, {
    findById: (_id) => Effect.fail(new NoTodoFound()),
    complete: (_id, _completedAt) => Effect.void,
  });
}
