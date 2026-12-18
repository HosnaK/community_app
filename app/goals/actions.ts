"use server";

import { revalidatePath } from "next/cache";
import { moderateUpdate } from "@/lib/moderation";
import { isUuid } from "@/lib/uuid";
import { getSessionUser } from "@/lib/session";

export type GoalActionState = { error?: string; ok?: boolean } | null;

export async function createGoal(
  _state: GoalActionState,
  formData: FormData,
): Promise<GoalActionState> {
  const title = String(formData.get("title") ?? "").trim();
  const targetDate = String(formData.get("targetDate") ?? "").trim();

  if (!title) {
    return { error: "Add a title." };
  }

  const { supabase, userId } = await getSessionUser();
  if (!userId) {
    return { error: "You need to log in." };
  }

  const moderation = await moderateUpdate(title);
  if (moderation.decision === "block") {
    return { error: moderation.reason };
  }
  if (moderation.decision === "review") {
    return { error: "waiting for review, thank you for your patience" };
  }

  const { error } = await supabase.from("goals").insert({
    id: crypto.randomUUID(),
    user_id: userId,
    title,
    target_date: targetDate || null,
    created_at: new Date().toISOString(),
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/goals");
  revalidatePath("/feed");
  return { ok: true };
}

export async function deleteGoal(
  _state: GoalActionState,
  formData: FormData,
): Promise<GoalActionState> {
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) {
    return { error: "That goal could not be found." };
  }

  const { supabase, userId } = await getSessionUser();
  if (!userId) {
    return { error: "You need to log in." };
  }

  const { error } = await supabase
    .from("goals")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/goals");
  revalidatePath("/feed");
  revalidatePath(`/goals/${id}`);
  return { ok: true };
}
