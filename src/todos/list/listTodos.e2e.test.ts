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

test("as a user, I see my todos when I list them", () => {
  runCli(["--title", "Buy milk", "--description", "From the store"]);
  runCli(["--title", "Walk the dog"]);

  const result = runCli(["list"]);
  const stdout = new TextDecoder().decode(result.stdout);

  expect(result.exitCode).toBe(0);
  expect(stdout).toContain("Buy milk");
  expect(stdout).toContain("Walk the dog");
});

test("as a user, I see an empty list when I have no todos", () => {
  const result = runCli(["list"]);
  const stdout = new TextDecoder().decode(result.stdout);

  expect(result.exitCode).toBe(0);
  expect(stdout).toContain("No todos yet.");
});
