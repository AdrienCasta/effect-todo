import { beforeEach, describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { type Todo, type CreatedTodo, InfraError, TodoParseError, CryptoIdGeneratorLayer } from "../shared";
import { AppClockLive } from "../clock";
import { CreateTodoRepository, createTodo } from "./createTodo";

const runtimeLayer = Layer.merge(CryptoIdGeneratorLayer, AppClockLive);

const failLayer = Layer.succeed(CreateTodoRepository, {
  create: () => Effect.fail(new InfraError()),
});

test("as user, I want to create a new todo, to track all my todos", async () => {
  const { createTodoRepository, todos } = setUpCreateTodoRepository();
  await Effect.runPromise(
    createTodo({
      title: "Buy groceries",
      description: "Milk, Bread, Eggs, and Butter",
    }).pipe(Effect.provide(Layer.merge(createTodoRepository, runtimeLayer))),
  );
  expect(todos).toHaveLength(1);
});

test("as user, I see an error message when creating a new todo fails", async () => {
  const error = await Effect.runPromise(
    Effect.flip(
      createTodo({
        title: "Buy groceries",
        description: "Milk, Bread, Eggs, and Butter",
      }).pipe(Effect.provide(Layer.merge(failLayer, runtimeLayer))),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});

describe("as user, I see an error when I submit invalid data to create a todo", () => {
  let createTodoRepository: Layer.Layer<CreateTodoRepository>;
  beforeEach(() => {
    ({ createTodoRepository } = setUpCreateTodoRepository());
  });

  test("without a title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: "", description: "some description" }).pipe(
          Effect.provide(Layer.merge(createTodoRepository, runtimeLayer)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with a blank title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: "   ", description: "some description" }).pipe(
          Effect.provide(Layer.merge(createTodoRepository, runtimeLayer)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("without a description", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: "Buy groceries" }).pipe(
          Effect.provide(Layer.merge(createTodoRepository, runtimeLayer)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with an invalid title type", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: 123, description: "some description" }).pipe(
          Effect.provide(Layer.merge(createTodoRepository, runtimeLayer)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with no data at all", async () => {
    const error = await Effect.runPromise(
      Effect.flip(createTodo(null).pipe(Effect.provide(Layer.merge(createTodoRepository, runtimeLayer)))),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });
});

function setUpCreateTodoRepository() {
  const todos: Todo[] = [];
  const createTodoRepository = Layer.succeed(CreateTodoRepository, {
    create: (todo: CreatedTodo) =>
      Effect.sync(() => {
        todos.push(todo);
      }),
  });
  return { createTodoRepository, todos };
}
