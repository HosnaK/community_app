import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { PostUpdateForm } from "@/app/goals/[id]/post-update-form";
import { EmptyState, ErrorState, LoadingState } from "@/components/async-states";
import { formatDate } from "@/lib/dates";
import { getSessionUser } from "@/lib/session";
import { isUuid } from "@/lib/uuid";

export default function GoalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <Link
        href="/goals"
        className="text-sm font-normal text-secondary hover:underline"
      >
        My Goals
      </Link>
      <Suspense fallback={<LoadingState>Loading goal…</LoadingState>}>
        <GoalDetail params={params} />
      </Suspense>
    </main>
  );
}

async function GoalDetail({ params }: { params: Promise<{ id: string }> }) {
  await io();
  const { id } = await params;

  if (!isUuid(id)) {
    return <ErrorState>This goal could not be found.</ErrorState>;
  }

  const { supabase, userId } = await getSessionUser();
  if (!userId) {
    return <ErrorState>You need to log in.</ErrorState>;
  }

  const { data: goal, error: goalError } = await supabase
    .from("goals")
    .select("id, title, target_date, user_id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (goalError) {
    return <ErrorState>{goalError.message}</ErrorState>;
  }

  if (!goal) {
    return <ErrorState>This goal could not be found.</ErrorState>;
  }

  const { data: updates, error: updatesError } = await supabase
    .from("updates")
    .select("id, text, status, moderation_reason, created_at")
    .eq("goal_id", goal.id)
    .order("created_at", { ascending: false });

  const target = formatDate(goal.target_date);

  return (
    <>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">{goal.title}</h1>
      {target ? (
        <p className="subheading mt-2 text-sm">Target {target}</p>
      ) : null}
      {updatesError ? <ErrorState>{updatesError.message}</ErrorState> : null}
      {!updatesError && (!updates || updates.length === 0) ? (
        <EmptyState>No updates yet.</EmptyState>
      ) : null}
      {!updatesError && updates && updates.length > 0 ? (
        <ul className="mt-8 flex flex-col gap-3">
          {updates.map((update) => (
            <li key={update.id} className={updateCardClass(update.status)}>
              <p className="whitespace-pre-wrap">{update.text}</p>
              <p className="mt-2 text-sm font-normal text-foreground">
                {formatDate(update.created_at)}
              </p>
              {update.status === "review" ? (
                <p className="mt-2 text-sm font-normal text-yellow-800">
                  waiting for review, thank you for your patience
                </p>
              ) : null}
              {update.status === "block" ? (
                <p className="mt-2 text-sm font-normal text-red-700">
                  {update.moderation_reason || "This update can't be posted."}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <PostUpdateForm goalId={goal.id} />
    </>
  );
}

function updateCardClass(status: string) {
  if (status === "review") {
    return "rounded-2xl border border-yellow-400 bg-yellow-50 px-5 py-4";
  }
  if (status === "block") {
    return "rounded-2xl border border-red-400 bg-red-50 px-5 py-4 opacity-60";
  }
  return "rounded-2xl border border-secondary/25 bg-background px-5 py-4";
}
