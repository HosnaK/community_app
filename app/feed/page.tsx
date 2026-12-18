import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { CheerButton } from "@/app/feed/cheer-button";
import { EmptyState, ErrorState, LoadingState } from "@/components/async-states";
import { formatDate } from "@/lib/dates";
import { containsLink } from "@/lib/moderation";
import { getSessionUser } from "@/lib/session";

type FeedGoal = { title: string } | { title: string }[] | null;
type FeedCheer = { user_id: string };
type FeedRow = {
  id: string;
  text: string;
  created_at: string;
  user_id: string;
  goal_id: string;
  goals: FeedGoal;
  cheers: FeedCheer[] | null;
};

type GoalRow = {
  id: string;
  title: string;
  created_at: string;
  user_id: string;
};

export default function FeedPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Feed</h1>
        <Link
          href="/goals"
          className="shrink-0 bg-accent px-4 py-2 text-sm font-light text-foreground"
        >
          Post a goal
        </Link>
      </div>
      <p className="subheading mt-2 max-w-xl">
        Published progress from everyone, newest first.
      </p>
      <Suspense fallback={<LoadingState>Loading feed…</LoadingState>}>
        <FeedList />
      </Suspense>
    </main>
  );
}

async function FeedList() {
  await io();
  const { supabase, userId } = await getSessionUser();

  if (!userId) {
    return <ErrorState>You need to log in.</ErrorState>;
  }

  const [{ data, error }, { data: goalData, error: goalError }] = await Promise.all([
    supabase
      .from("updates")
      .select("id, text, created_at, user_id, goal_id, goals(title), cheers(user_id)")
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    supabase
      .from("goals")
      .select("id, title, created_at, user_id")
      .order("created_at", { ascending: false }),
  ]);

  if (error) {
    return <ErrorState>{error.message}</ErrorState>;
  }
  if (goalError) {
    return <ErrorState>{goalError.message}</ErrorState>;
  }

  const updates = (data ?? []) as FeedRow[];
  const publishedGoalIds = new Set(updates.map((update) => update.goal_id));
  const goals = ((goalData ?? []) as GoalRow[]).filter(
    (goal) => !containsLink(goal.title) && !publishedGoalIds.has(goal.id),
  );

  if (updates.length === 0 && goals.length === 0) {
    return <EmptyState>No progress updates yet.</EmptyState>;
  }

  const items = [
    ...updates.map((update) => ({
      kind: "update" as const,
      created_at: update.created_at,
      update,
    })),
    ...goals.map((goal) => ({
      kind: "goal" as const,
      created_at: goal.created_at,
      goal,
    })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <ul className="mt-8 flex flex-col gap-3">
      {items.map((item) => {
        if (item.kind === "goal") {
          const posted = formatDate(item.goal.created_at);
          return (
            <li
              key={item.goal.id}
              data-testid="feed-card"
              className="rounded-2xl border border-secondary/25 bg-background px-5 py-4"
            >
              <h2 className="text-lg font-normal tracking-tight text-secondary">
                {item.goal.title}
              </h2>
              {posted ? (
                <p className="mt-1 text-sm font-normal text-foreground">{posted}</p>
              ) : null}
            </li>
          );
        }

        const update = item.update;
        const cheers = update.cheers ?? [];
        const posted = formatDate(update.created_at);
        return (
          <li
            key={update.id}
            data-testid="feed-card"
            className="rounded-2xl border border-secondary/25 bg-background px-5 py-4"
          >
            <h2 className="text-lg font-normal tracking-tight text-secondary">
              {goalTitle(update.goals)}
            </h2>
            {posted ? (
              <p className="mt-1 text-sm font-normal text-foreground">{posted}</p>
            ) : null}
            <p className="mt-3 whitespace-pre-wrap">{update.text}</p>
            <CheerButton
              updateId={update.id}
              count={cheers.length}
              cheered={cheers.some((cheer) => cheer.user_id === userId)}
            />
          </li>
        );
      })}
    </ul>
  );
}

function goalTitle(goal: FeedGoal) {
  if (!goal) return "Untitled goal";
  if (Array.isArray(goal)) return goal[0]?.title ?? "Untitled goal";
  return goal.title;
}
