import { beforeEach, describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import {
  type NewTodo,
  type Todo,
  InfraError,
  TodoParseError,
  CreateTodoRepository,
  createTodo,
} from "./createTodo";

class InMemoryCreateTodoRepository {
  todos: Todo[] = [];
  constructor(private generate: () => string = () => crypto.randomUUID()) {}

  create(newTodo: NewTodo): Effect.Effect<{ id: string }, InfraError, never> {
    return Effect.sync(() => {
      const id = this.generate();
      this.todos.push({ ...newTodo, id, dateCreated: new Date() });
      return { id };
    });
  }
}

class InMemoryFailedCreateTodoRepository {
  create(_newTodo: NewTodo): Effect.Effect<{ id: string }, InfraError, never> {
    return Effect.fail(new InfraError());
  }
}

test("as user, I want to create a new todo, to track all my todos", async () => {
  const repository = new InMemoryCreateTodoRepository();
  await Effect.runPromise(
    createTodo({
      title: "Buy groceries",
      description: "Milk, Bread, Eggs, and Butter",
    }).pipe(Effect.provide(Layer.succeed(CreateTodoRepository, repository))),
  );
  expect(repository.todos).toHaveLength(1);
});

test("as user, I see an error message when creating a new todo fails", async () => {
  const error = await Effect.runPromise(
    Effect.flip(
      createTodo({
        title: "Buy groceries",
        description: "Milk, Bread, Eggs, and Butter",
      }).pipe(
        Effect.provide(
          Layer.succeed(
            CreateTodoRepository,
            new InMemoryFailedCreateTodoRepository(),
          ),
        ),
      ),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});

describe("as user, I see an error when I submit invalid data to create a todo", () => {
  let repository: InMemoryCreateTodoRepository;
  beforeEach(() => {
    repository = new InMemoryCreateTodoRepository();
  });

  test("without a title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: "", description: "some description" }).pipe(
          Effect.provide(Layer.succeed(CreateTodoRepository, repository)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with a blank title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: "   ", description: "some description" }).pipe(
          Effect.provide(Layer.succeed(CreateTodoRepository, repository)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("without a description", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: "Buy groceries" }).pipe(
          Effect.provide(Layer.succeed(CreateTodoRepository, repository)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with an invalid title type", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo({ title: 123, description: "some description" }).pipe(
          Effect.provide(Layer.succeed(CreateTodoRepository, repository)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with no data at all", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        createTodo(null).pipe(
          Effect.provide(Layer.succeed(CreateTodoRepository, repository)),
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });
});
