# hello-effect

Full-stack todo app built as a learning project for the [Effect](https://effect.website) library.

## Stack

- **Runtime**: Bun
- **Backend**: Effect + @effect/platform-bun, SQLite (bun:sqlite)
- **Frontend**: React 19, Vite, Tailwind CSS, shadcn/ui
- **Tests**: Bun test (BDD acceptance tests)

## Running

**Backend**

```bash
bun install
cp .env.example .env
bun run server:dev
```

Env vars: `PORT` (default 3001), `TODO_DB_PATH` (default `todos.db`)

**Frontend**

```bash
cd frontend
bun install
cp .env.example .env.local
bun run dev
```

Env vars: `VITE_API_URL` (default `http://localhost:3001`)

````

**Tests**

```bash
bun test
````

## API

| Method   | Path                  | Description     |
| -------- | --------------------- | --------------- |
| `GET`    | `/todos`              | List todos      |
| `POST`   | `/todos`              | Create a todo   |
| `POST`   | `/todos/:id/complete` | Complete a todo |
| `PATCH`  | `/todos/:id`          | Edit a todo     |
| `DELETE` | `/todos/:id`          | Delete a todo   |
