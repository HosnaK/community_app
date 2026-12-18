import { loadEnvConfig } from "@next/env";
import { cleanupTestUsers } from "./cleanup-users";

export default async function globalTeardown() {
  loadEnvConfig(process.cwd());
  await cleanupTestUsers();
}
