"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/session";
import { isUuid } from "@/lib/uuid";

export async function toggleCheer(updateId: string) {
  if (!isUuid(updateId)) {
    return { error: "That update could not be found." };
  }

  const { supabase, userId } = await getSessionUser();
  if (!userId) {
    return { error: "You need to log in." };
  }

  const existing = await supabase
    .from("cheers")
    .select("id")
    .eq("update_id", updateId)
    .eq("user_id", userId)
    .maybeSingle();

  if (existing.error) {
    return { error: existing.error.message };
  }

  if (existing.data) {
    const removed = await supabase.from("cheers").delete().eq("id", existing.data.id);
    if (removed.error) return { error: removed.error.message };
  } else {
    const inserted = await supabase.from("cheers").insert({
      id: crypto.randomUUID(),
      update_id: updateId,
      user_id: userId,
      created_at: new Date().toISOString(),
    });
    if (inserted.error) return { error: inserted.error.message };
  }

  revalidatePath("/feed");
  return {};
}
