import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type TestUser = {
  id: string;
  email: string;
  password: string;
  displayName: string;
};

const usersFile = path.join(process.cwd(), "tests", ".run", "users.json");

export function usersPath() {
  return usersFile;
}

export async function writeTestUsers(users: TestUser[]) {
  await mkdir(path.dirname(usersFile), { recursive: true });
  await writeFile(usersFile, JSON.stringify(users), { mode: 0o600 });
}

export async function readTestUsers() {
  const raw = await readFile(usersFile, "utf8");
  return JSON.parse(raw) as TestUser[];
}

export function fakePassword() {
  return randomBytes(18).toString("base64url");
}
