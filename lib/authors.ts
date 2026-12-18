import { createAdminClient } from "@/lib/supabase/admin";

export async function authorEmails(userIds: string[]) {
  const emails = new Map<string, string>();
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return emails;

  const admin = createAdminClient();
  await Promise.all(
    ids.map(async (id) => {
      const { data } = await admin.auth.admin.getUserById(id);
      if (data.user?.email) emails.set(id, data.user.email);
    }),
  );

  return emails;
}
