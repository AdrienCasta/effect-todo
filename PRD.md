# PRD: Effect-ts Todo App — Learning Curriculum

## Problem Statement

A developer learning Effect-ts lacks a structured, realistic project to internalize its core concepts: Layers & dependency injection, typed error handling, Schema & validation, HTTP with `@effect/platform`, and testing patterns. Toy examples don't stick; a complete CRUD app with two delivery layers does.

## Solution

Build a single-user todo list app in two phases:

- **Phase 1 — CLI**: subcommand-driven interface backed by SQLite, teaching Layers, DI, and error handling end-to-end.
- **Phase 2 — HTTP API**: REST API built with `@effect/platform`, reusing the same domain and persistence layers, then extended with OpenAPI spec generation.

## User Stories

1. As a user, I want to create a todo with a title and description, so that I can track things I need to do.
2. As a user, I want to see an error when I submit a todo with an empty title, so that I know my input was invalid.
3. As a user, I want to see an error when I submit a todo with a blank (whitespace-only) title, so that I can't create meaningless todos.
4. As a user, I want to list all my todos, so that I can see everything I need to do.
5. As a user, I want to mark a todo as complete, so that I can track my progress.
6. As a user, I want to see an error when I try to complete a todo that doesn't exist, so that I know I used the wrong ID.
7. As a user, I want to delete a todo, so that I can remove things I no longer need to track.
8. As a user, I want to see an error when I try to delete a todo that doesn't exist, so that I know I used the wrong ID.
9. As a user, I want to update a todo's title or description, so that I can correct mistakes or refine my notes.
10. As a user, I want to see an error when I try to update a todo that doesn't exist, so that I know I used the wrong ID.
11. As a user, I want to see an error when I try to update a todo with an invalid title, so that I can't corrupt my data.
12. As a CLI user, I want to run `todo create <title> <description>` and see the new todo's ID, so that I can reference it later.
13. As a CLI user, I want to run `todo list` and see all my todos with their IDs and status, so that I can decide what to do next.
14. As a CLI user, I want to run `todo complete <id>` to mark a todo as done, so that I can track progress from the terminal.
15. As a CLI user, I want to run `todo delete <id>` to remove a todo, so that I can clean up from the terminal.
16. As a CLI user, I want to run `todo update <id> <title> <description>` to edit a todo, so that I can correct mistakes from the terminal.
17. As a CLI user, I want to see a clear error message when a command fails, so that I know what went wrong.
18. As an API user, I want to `POST /todos` to create a todo, so that I can integrate with the app programmatically.
19. As an API user, I want to `GET /todos` to list all todos, so that I can fetch my todo list programmatically.
20. As an API user, I want to `PATCH /todos/:id/complete` to mark a todo as done, so that I can update status via HTTP.
21. As an API user, I want to `DELETE /todos/:id` to remove a todo, so that I can delete via HTTP.
22. As an API user, I want to `PUT /todos/:id` to update a todo, so that I can edit via HTTP.
23. As an API user, I want to receive a `404` when I reference a todo that doesn't exist, so that I can handle missing resources correctly.
24. As an API user, I want to receive a `422` with a validation message when I submit invalid data, so that I can fix my request.
25. As an API user, I want to access an OpenAPI spec at `GET /docs`, so that I can explore and understand the API.

## Implementation Decisions

### Domain use cases
- One Effect per operation: `createTodo`, `listTodos`, `completeTodo`, `deleteTodo`, `updateTodo`.
- Each Effect depends only on the `TodoRepository` service — no delivery-layer concerns.
- New typed errors: `TodoNotFoundError` (for complete/delete/update on unknown IDs), alongside existing `TodoParseError` and `InfraError`.
- `Todo` gains a `completedAt: Date | null` field to represent completion state.

### TodoRepository interface
- Extends to: `create`, `list`, `findById`, `update`, `delete`.
- The interface is the contract — delivery layers and use cases only depend on it, never on a concrete implementation.

### Persistence — SQLite Layer
- `SqliteTodoRepository` implements `TodoRepository` using `bun:sqlite`.
- Exposed as an Effect `Layer` so it can be swapped (e.g. back to in-memory in tests).
- This is the primary lesson in Layer composition and dependency injection.

### Layer graph
- `SqliteTodoRepositoryLayer` provides `TodoRepository`.
- Use case effects are composed into a program that is provided the full Layer graph at the edge (CLI entry point or HTTP server).

### CLI — Phase 1
- Subcommands: `create`, `list`, `complete`, `delete`, `update`.
- Argument parsing via `process.argv` or a minimal helper — no heavy CLI framework needed.
- Output is plain text to stdout; errors go to stderr with a non-zero exit code.
- The CLI entry point is the only place `Effect.runPromise` is called and Layers are composed.

### HTTP — Phase 2
- Built with `@effect/platform` `HttpRouter` and `HttpServer`.
- Endpoints mirror CLI subcommands 1:1.
- Request bodies and responses are validated with Effect Schema — the same schemas used in domain use cases.
- Error mapping: `TodoNotFoundError` → 404, `TodoParseError` → 422, `InfraError` → 500.
- OpenAPI spec derived from Effect Schema definitions; served at `GET /docs`.

## Testing Decisions

A good test asserts observable behavior from the outside — what the system returns or what state it produces — not how it does it internally. No assertions on private methods, internal counters, or implementation-specific side effects.

### What to test
- **Use cases (unit)** — each use case tested with `InMemoryTodoRepository`. Covers happy path and all typed error cases. Prior art: `createTodo.test.ts`.
- **SQLite repository (integration)** — `SqliteTodoRepository` tested against a real in-process SQLite DB (not mocked). Covers create, list, findById, update, delete. Prior art: `createTodo.integration.test.ts`.
- **CLI (e2e)** — spawn the CLI as a subprocess, assert stdout/stderr and exit code. Prior art: `createTodo.e2e.test.ts`.
- **HTTP (e2e)** — start the HTTP server in-process, send real HTTP requests, assert response status and body.

### What not to test
- Internal Layer wiring.
- SQL query strings.
- Argument parsing logic in isolation.

## Out of Scope

- Multi-user support / authentication.
- Due dates, priorities, tags, or any richer data model.
- A web frontend or interactive TUI.
- Deployment, containerisation, or CI/CD.

## Further Notes

The two-phase delivery sequence (CLI → HTTP) is the core architectural lesson: the same domain and persistence Layers are reused unchanged. If the Layer boundaries are correct, swapping the delivery layer requires no changes to `src/todos/`.
