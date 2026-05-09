import { afterEach, beforeEach, test, expect } from "bun:test";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

let dbPath: string;

beforeEach(() => {
  dbPath = join(tmpdir(), `todo-e2e-${crypto.randomUUID()}.db`);
});

afterEach(() => {
  rmSync(dbPath, { force: true });
});

function runCli(args: string[]) {
  return Bun.spawnSync(["bun", "run", "index.ts", ...args], {
    cwd: join(import.meta.dir, "../../.."),
    env: { ...process.env, TODO_DB_PATH: dbPath },
  });
}

test("as a user, I see a confirmation with the todo id when I create a todo", () => {
  const result = runCli(["--title", "Buy milk", "--description", "From the store"]);
  const stdout = new TextDecoder().decode(result.stdout);
  expect(result.exitCode).toBe(0);
  expect(stdout).toContain("Todo created: Buy milk");
  expect(stdout).toMatch(/\(id: [0-9a-f-]{36}\)/);
});

test("as a user, I see an error when I omit the title", () => {
  const result = runCli(["--description", "No title here"]);
  expect(result.exitCode).toBe(1);
  const stderr = new TextDecoder().decode(result.stderr);
  expect(stderr).toContain("Error");
});

test("as a user, I can create a todo without a description", () => {
  const result = runCli(["--title", "Plain todo"]);
  const stdout = new TextDecoder().decode(result.stdout);
  expect(result.exitCode).toBe(0);
  expect(stdout).toContain("Todo created: Plain todo");
});
