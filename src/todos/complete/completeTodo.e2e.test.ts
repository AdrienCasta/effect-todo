import { afterEach, beforeEach, expect, test } from "bun:test";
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

test("as a CLI user, I want to run todo complete <id> to mark a todo as done, so that I can track progress from the terminal", () => {
  const create = runCli(["--title", "Buy milk", "--description", "From the store"]);
  const createStdout = new TextDecoder().decode(create.stdout);
  const match = createStdout.match(/id: ([0-9a-f-]{36})/);
  const id = match![1]!;

  const result = runCli(["complete", id]);
  const stdout = new TextDecoder().decode(result.stdout);

  expect(result.exitCode).toBe(0);
  expect(stdout).toContain(id);
});

test("as a CLI user, I see an error when I try to complete a todo that doesn't exist, so that I know I used the wrong ID", () => {
  const result = runCli(["complete", "nonexistent-id"]);
  const stderr = new TextDecoder().decode(result.stderr);

  expect(result.exitCode).toBe(1);
  expect(stderr).toContain("not found");
});
