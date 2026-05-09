import { Context, Effect } from "effect";
import { type Todo, DataCorruptionError, InfraError } from "../shared";

export class ListTodosRepository extends Context.Tag("ListTodosRepository")<
  ListTodosRepository,
  {
    readonly list: () => Effect.Effect<Todo[], InfraError | DataCorruptionError, never>;
  }
>() {}

export const listTodos = () =>
  Effect.flatMap(ListTodosRepository, (repo) => repo.list());
