import { Context, Effect } from "effect";
import { type Todo, InfraError } from "./createTodo";

export class ListTodosRepository extends Context.Tag("ListTodosRepository")<
  ListTodosRepository,
  {
    readonly list: () => Effect.Effect<Todo[], InfraError, never>;
  }
>() {}

export const listTodos = () =>
  Effect.flatMap(ListTodosRepository, (repo) => repo.list());
