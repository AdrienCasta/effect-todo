import { expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { type Todo, NoTodoFound, TodoAlreadyCompleted } from "../shared";
import { type EditTodoInput, EditTodoRepository, editTodo, NoFieldsProvided } from "./editTodo";

test("as a user, I want to edit a todo's title so that I can correct mistakes", async () => {
  const { repo, capturedPatch } = withActiveTodo();

  await Effect.runPromise(
    editTodo("1", { title: "Updated title" }).pipe(Effect.provide(repo)),
  );

  expect(capturedPatch.title).toBe("Updated title");
});

test("as a user, I want to edit a todo's description so that I can add more detail", async () => {
  const { repo, capturedPatch } = withActiveTodo();

  await Effect.runPromise(
    editTodo("1", { description: "New description" }).pipe(Effect.provide(repo)),
  );

  expect(capturedPatch.description).toBe("New description");
});

test("as a user, I want to edit both title and description at once", async () => {
  const { repo, capturedPatch } = withActiveTodo();

  await Effect.runPromise(
    editTodo("1", { title: "New title", description: "New description" }).pipe(Effect.provide(repo)),
  );

  expect(capturedPatch.title).toBe("New title");
  expect(capturedPatch.description).toBe("New description");
});

test("as a user, I see an error when I try to edit a todo without providing any fields", async () => {
  const { repo } = withActiveTodo();

  const error = await Effect.runPromise(
    Effect.flip(
      editTodo("1", {}).pipe(Effect.provide(repo)),
    ),
  );

  expect(error).toBeInstanceOf(NoFieldsProvided);
});

test("as a user, I see an error when I try to edit a completed todo", async () => {
  const completedTodo: Todo = {
    id: "1",
    title: "Done",
    description: "",
    dateCreated: new Date(0),
    completedAt: new Date("2024-01-01"),
  };
  const repo = Layer.succeed(EditTodoRepository, {
    findById: (_id) => Effect.succeed(completedTodo),
    update: (_id, _patch) => Effect.void,
  });

  const error = await Effect.runPromise(
    Effect.flip(
      editTodo("1", { title: "New title" }).pipe(Effect.provide(repo)),
    ),
  );

  expect(error).toBeInstanceOf(TodoAlreadyCompleted);
});

test("as a user, I see an error when I try to edit a todo that does not exist", async () => {
  const repo = Layer.succeed(EditTodoRepository, {
    findById: (_id) => Effect.fail(new NoTodoFound()),
    update: (_id, _patch) => Effect.void,
  });

  const error = await Effect.runPromise(
    Effect.flip(
      editTodo("nonexistent", { title: "New title" }).pipe(Effect.provide(repo)),
    ),
  );

  expect(error).toBeInstanceOf(NoTodoFound);
});

function withActiveTodo() {
  const activeTodo: Todo = {
    id: "1",
    title: "Original title",
    description: "",
    dateCreated: new Date(0),
    completedAt: null,
  };
  const capturedPatch: EditTodoInput = {};
  const repo = Layer.succeed(EditTodoRepository, {
    findById: (_id) => Effect.succeed(activeTodo),
    update: (_id, patch) => {
      Object.assign(capturedPatch, patch);
      return Effect.void;
    },
  });
  return { repo, capturedPatch };
}
