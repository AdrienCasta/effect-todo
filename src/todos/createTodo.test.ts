import { beforeEach, describe, expect, test } from "bun:test";
import { Effect } from "effect";
import { type NewTodo, type Todo, type TodoRepository, InfraError, TodoParseError, createTodo } from "./createTodo";

class InMemoryTodoRepository implements TodoRepository {
  todos: Todo[] = [];

  create(newTodo: NewTodo) {
    return Effect.sync(() => {
      this.todos.push({ ...newTodo, id: crypto.randomUUID(), dateCreated: new Date() });
    });
  }
}

class InMemoryFailedTodoRepository implements TodoRepository {
  create(_newTodo: NewTodo) {
    return Effect.fail(new InfraError());
  }
}

test("as user, I want to create a new todo, to track all my todos", async () => {
  const todoRepository = new InMemoryTodoRepository();
  await Effect.runPromise(
    createTodo({ title: "Buy groceries", description: "Milk, Bread, Eggs, and Butter" }, { todoRepository }),
  );
  expect(todoRepository.todos).toHaveLength(1);
});

test("as user, I see an error message when creating a new todo fails", async () => {
  const error = await Effect.runPromise(
    Effect.flip(
      createTodo(
        { title: "Buy groceries", description: "Milk, Bread, Eggs, and Butter" },
        { todoRepository: new InMemoryFailedTodoRepository() },
      ),
    ),
  );
  expect(error).toBeInstanceOf(InfraError);
});

describe("as user, I see an error when I submit invalid data to create a todo", () => {
  let todoRepository: InMemoryTodoRepository;
  beforeEach(() => { todoRepository = new InMemoryTodoRepository(); });

  test("without a title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(createTodo({ title: "", description: "some description" }, { todoRepository })),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with a blank title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(createTodo({ title: "   ", description: "some description" }, { todoRepository })),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("without a description", async () => {
    const error = await Effect.runPromise(
      Effect.flip(createTodo({ title: "Buy groceries" }, { todoRepository })),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with an invalid title type", async () => {
    const error = await Effect.runPromise(
      Effect.flip(createTodo({ title: 123, description: "some description" }, { todoRepository })),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });

  test("with no data at all", async () => {
    const error = await Effect.runPromise(
      Effect.flip(createTodo(null, { todoRepository })),
    );
    expect(error).toBeInstanceOf(TodoParseError);
  });
});
