import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { moderateUpdate } from "@/lib/moderation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/session";
import { isUuid } from "@/lib/uuid";

export async function POST(request: Request) {
  const { supabase, userId } = await getSessionUser();
  if (!userId) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let payload: { goalId?: unknown; text?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a goal and an update." }, { status: 400 });
  }

  const goalId = typeof payload.goalId === "string" ? payload.goalId : "";
  const text = typeof payload.text === "string" ? payload.text.trim() : "";

  if (!isUuid(goalId) || !text) {
    return NextResponse.json(
      { error: "Write an update for one of your goals." },
      { status: 400 },
    );
  }

  const { data: goal, error: goalError } = await supabase
    .from("goals")
    .select("id, user_id")
    .eq("id", goalId)
    .maybeSingle();

  if (goalError) {
    return NextResponse.json({ error: goalError.message }, { status: 400 });
  }

  if (!goal || goal.user_id !== userId) {
    return NextResponse.json(
      { error: "You can only post updates on your own goals." },
      { status: 403 },
    );
  }

  const moderation = await moderateUpdate(text);
  if (moderation.decision === "block") {
    return NextResponse.json(
      { error: moderation.reason, status: "block" },
      { status: 422 },
    );
  }

  const status = moderation.decision === "allow" ? "published" : "review";
  const admin = createAdminClient();
  const { error: insertError } = await admin.from("updates").insert({
    id: crypto.randomUUID(),
    goal_id: goalId,
    user_id: userId,
    text,
    status,
    moderation_reason: moderation.reason,
    created_at: new Date().toISOString(),
  });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 400 });
  }

  revalidatePath(`/goals/${goalId}`);
  revalidatePath("/feed");

  if (status === "review") {
    return NextResponse.json(
      { error: "waiting for review, thank you for your patience", status },
      { status: 422 },
    );
  }

  return NextResponse.json({ ok: true, status });
}
