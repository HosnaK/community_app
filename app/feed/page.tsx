import { Suspense } from "react";
import { io } from "next/cache";
import { CheerButton } from "@/app/feed/cheer-button";
import { EmptyState, ErrorState, LoadingState } from "@/components/async-states";
import { authorEmails } from "@/lib/authors";
import { formatDate } from "@/lib/dates";
import { getSessionUser } from "@/lib/session";

type FeedGoal = { title: string } | { title: string }[] | null;
type FeedCheer = { user_id: string };
type FeedRow = {
  id: string;
  text: string;
  created_at: string;
  user_id: string;
  goals: FeedGoal;
  cheers: FeedCheer[] | null;
};

export default function FeedPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Feed</h1>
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

  const { data, error } = await supabase
    .from("updates")
    .select("id, text, created_at, user_id, goals(title), cheers(user_id)")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) {
    return <ErrorState>{error.message}</ErrorState>;
  }

  const updates = (data ?? []) as FeedRow[];
  if (updates.length === 0) {
    return <EmptyState>No progress updates yet.</EmptyState>;
  }

  let emails = new Map<string, string>();
  try {
    emails = await authorEmails(updates.map((update) => update.user_id));
  } catch {
    emails = new Map();
  }

  return (
    <ul className="mt-8 flex flex-col gap-3">
      {updates.map((update) => {
        const cheers = update.cheers ?? [];
        const posted = formatDate(update.created_at);
        return (
          <li
            key={update.id}
            className="rounded-2xl border border-secondary/25 bg-background px-5 py-4"
          >
            <h2 className="text-lg font-normal tracking-tight text-secondary">
              {goalTitle(update.goals)}
            </h2>
            <p className="mt-1 text-sm font-normal text-foreground">
              {emails.get(update.user_id) ?? "Unknown author"}
              {posted ? ` · ${posted}` : ""}
            </p>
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
