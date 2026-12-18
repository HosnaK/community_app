import { loadEnvConfig } from "@next/env";
import { createAdminClient } from "../lib/supabase/admin";
import { cleanupTestUsers } from "./cleanup-users";
import { fakePassword, writeTestUsers, type TestUser } from "./users";

const names = [
  { slug: "sara", displayName: "Sara Nguyen" },
  { slug: "jordan", displayName: "Jordan Lee" },
  { slug: "alex", displayName: "Alex Rivera" },
];

export default async function globalSetup() {
  loadEnvConfig(process.cwd());
  const admin = createAdminClient();
  const runId = Date.now();
  const created: TestUser[] = [];

  try {
    for (const person of names) {
      const email = `${person.slug}.test+${runId}@example.com`;
      const password = fakePassword();
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: person.displayName },
      });

      if (error || !data.user) {
        throw new Error(error?.message ?? "Could not create a test user.");
      }

      created.push({
        id: data.user.id,
        email,
        password,
        displayName: person.displayName,
      });
      await writeTestUsers(created);
    }
  } catch (error) {
    await writeTestUsers(created);
    await cleanupTestUsers();
    throw error;
  }
}
