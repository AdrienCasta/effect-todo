import { Database } from "bun:sqlite";
import { Effect, Layer } from "effect";
import { DB, InfraError } from "./shared";

export const SqliteDBLayer = (path: string): Layer.Layer<DB> =>
  Layer.sync(DB, () => {
    const db = new Database(path);
    db.run(`CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      dateCreated TEXT NOT NULL,
      completedAt TEXT
    )`);
    return DB.of({
      query: <T>(sql: string, params?: unknown[]) =>
        Effect.try({
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          try: () => db.query<T, any>(sql).all(...((params ?? []) as any[])),
          catch: () => new InfraError(),
        }),
      run: (sql: string, params?: unknown[]) =>
        Effect.try({
          try: () => {
            const result = db.run(sql, (params ?? []) as any[]);
            return { changes: result.changes };
          },
          catch: () => new InfraError(),
        }),
    });
  });
