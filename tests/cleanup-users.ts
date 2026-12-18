import { createAdminClient } from "../lib/supabase/admin";
import { readTestUsers } from "./users";

export async function cleanupTestUsers() {
  let users: Awaited<ReturnType<typeof readTestUsers>>;
  try {
    users = await readTestUsers();
  } catch {
    return;
  }

  const ids = users.map((user) => user.id).filter(Boolean);
  if (ids.length === 0) return;

  const admin = createAdminClient();
  const { data: updates, error: updatesError } = await admin
    .from("updates")
    .select("id")
    .in("user_id", ids);
  if (updatesError) throw new Error(updatesError.message);

  const updateIds = (updates ?? []).map((update) => update.id);
  if (updateIds.length > 0) {
    const { error } = await admin.from("cheers").delete().in("update_id", updateIds);
    if (error) throw new Error(error.message);
  }

  const { error: cheersError } = await admin.from("cheers").delete().in("user_id", ids);
  if (cheersError) throw new Error(cheersError.message);

  const { error: ownUpdatesError } = await admin.from("updates").delete().in("user_id", ids);
  if (ownUpdatesError) throw new Error(ownUpdatesError.message);

  const { error: goalsError } = await admin.from("goals").delete().in("user_id", ids);
  if (goalsError) throw new Error(goalsError.message);

  const { error: coachError } = await admin.from("coach_requests").delete().in("user_id", ids);
  if (coachError && !/permission denied/i.test(coachError.message)) {
    throw new Error(coachError.message);
  }

  for (const id of ids) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw new Error(error.message);
  }
}
