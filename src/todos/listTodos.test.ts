import { expect, test } from "bun:test";
import { Effect } from "effect";
import { type Todo, InfraError } from "./createTodo";
import { ListTodosRepository, listTodos } from "./listTodos";

test("as a user, I want to see all my todos, so I can decide what to do next", async () => {
  const todos: Todo[] = [
    { id: "1", title: "Buy groceries", description: "Milk and eggs", dateCreated: new Date(), completedAt: null },
    { id: "2", title: "Call dentist", description: "", dateCreated: new Date(), completedAt: null },
  ];

  const result = await Effect.runPromise(
    Effect.provideService(listTodos(), ListTodosRepository, {
      list: (): Effect.Effect<Todo[], InfraError> => Effect.sync(() => todos),
    }),
  );

  const [first, second] = result;
  expect(result).toHaveLength(2);
  expect(first?.title).toBe("Buy groceries");
  expect(second?.title).toBe("Call dentist");
});

test("as a user, I see an empty list when I have no todos", async () => {
  const result = await Effect.runPromise(
    Effect.provideService(listTodos(), ListTodosRepository, {
      list: (): Effect.Effect<Todo[], InfraError> => Effect.sync(() => []),
    }),
  );

  expect(result).toHaveLength(0);
});
