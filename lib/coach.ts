import { createAdminClient } from "@/lib/supabase/admin";

export const DAILY_COACH_LIMIT = 10;

export const fallbackCoachReply = {
  next_step: "Pick one goal and do the smallest next piece of it today.",
  tip: "A short, concrete step is enough. You do not have to finish the whole goal.",
};

export async function countCoachRequestsToday(userId: string) {
  const now = new Date();
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("coach_requests")
    .select("id")
    .eq("user_id", userId)
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString());

  if (error) {
    throw new Error(error.message || "Could not count coach tips.");
  }

  return data?.length ?? 0;
}

export function parseCoachReply(text: string) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced?.[1]?.trim() || trimmed;

  try {
    const value = JSON.parse(raw) as { next_step?: unknown; tip?: unknown };
    if (typeof value.next_step !== "string" || typeof value.tip !== "string") {
      return null;
    }
    const next_step = value.next_step.trim();
    const tip = value.tip.trim();
    if (!next_step || !tip) return null;
    return { next_step, tip };
  } catch {
    return null;
  }
}
