import { beforeEach, describe, expect, test } from "bun:test";
import { Effect } from "effect";
import {
  type NewTodo,
  type Todo,
  InfraError,
  TodoParseError,
  TodoRepository,
  createTodo,
} from "./createTodo";

class InMemoryTodoRepository {
  todos: Todo[] = [];

  create(newTodo: NewTodo) {
    return Effect.sync(() => {
      const id = crypto.randomUUID();
      this.todos.push({ ...newTodo, id, dateCreated: new Date() });
      return { id };
    });
  }
}

class InMemoryFailedTodoRepository {
  create(_newTodo: NewTodo): Effect.Effect<{ id: string }, InfraError> {
    return Effect.fail(new InfraError());
  }
}

test("as user, I want to create a new todo, to track all my todos", async () => {
  const todoRepository = new InMemoryTodoRepository();
  await Effect.runPromise(
    Effect.provideService(
      createTodo({
        title: "Buy groceries",
        description: "Milk, Bread, Eggs, and Butter",
      }),
      TodoRepository,
      todoRepository,
    ),
  );
  expect(todoRepository.todos).toHaveLength(1);
});

test("as user, I see an error message when creating a new todo fails", async () => {
  const error = await Effect.runPromise(
    Effect.flip(
      Effect.provideService(
        createTodo({
          title: "Buy groceries",
          description: "Milk, Bread, Eggs, and Butter",
        }),
        TodoRepository,
        new InMemoryFailedTodoRepository(),
      ),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});

describe("as user, I see an error when I submit invalid data to create a todo", () => {
  let todoRepository: InMemoryTodoRepository;
  beforeEach(() => {
    todoRepository = new InMemoryTodoRepository();
  });

  test("without a title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        Effect.provideService(
          createTodo({ title: "", description: "some description" }),
          TodoRepository,
          todoRepository,
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with a blank title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        Effect.provideService(
          createTodo({ title: "   ", description: "some description" }),
          TodoRepository,
          todoRepository,
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("without a description", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        Effect.provideService(
          createTodo({ title: "Buy groceries" }),
          TodoRepository,
          todoRepository,
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with an invalid title type", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        Effect.provideService(
          createTodo({ title: 123, description: "some description" }),
          TodoRepository,
          todoRepository,
        ),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with no data at all", async () => {
    const error = await Effect.runPromise(
      Effect.flip(
        Effect.provideService(createTodo(null), TodoRepository, todoRepository),
      ),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });
});
