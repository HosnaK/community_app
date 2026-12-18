import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { AskCoach } from "@/app/goals/ask-coach";
import { CreateGoalForm } from "@/app/goals/create-goal-form";
import { DeleteGoalButton } from "@/app/goals/delete-goal-button";
import { EmptyState, ErrorState, LoadingState } from "@/components/async-states";
import { DAILY_COACH_LIMIT, countCoachRequestsToday } from "@/lib/coach";
import { containsLink } from "@/lib/moderation";
import { formatDate } from "@/lib/dates";
import { getSessionUser } from "@/lib/session";

export default function MyGoalsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <Suspense
        fallback={
          <>
            <div className="flex items-center justify-between gap-4">
              <h1 className="text-3xl font-bold tracking-tight">My Goals</h1>
              <button
                type="button"
                disabled
                className="shrink-0 bg-accent px-4 py-2 text-sm font-light text-foreground disabled:opacity-60"
              >
                Ask my AI coach
              </button>
            </div>
            <p className="subheading mt-2 max-w-xl">Goals you are working on.</p>
            <CreateGoalForm />
            <LoadingState>Checking coach tips for today…</LoadingState>
          </>
        }
      >
        <CoachPanel />
      </Suspense>
      <Suspense fallback={<LoadingState>Loading goals…</LoadingState>}>
        <GoalsList />
      </Suspense>
    </main>
  );
}

async function CoachPanel() {
  await io();
  const { supabase, userId } = await getSessionUser();
  if (!userId) return null;

  const { data: goals } = await supabase
    .from("goals")
    .select("id, title")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  let used: number;
  try {
    used = await countCoachRequestsToday(userId);
  } catch {
    return (
      <>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight">My Goals</h1>
        </div>
        <p className="subheading mt-2 max-w-xl">Goals you are working on.</p>
        <CreateGoalForm />
        <ErrorState>Could not check coach tips for today.</ErrorState>
      </>
    );
  }

  return (
    <AskCoach
      remaining={Math.max(0, DAILY_COACH_LIMIT - used)}
      goals={(goals ?? [])
        .filter((goal) => !containsLink(goal.title))
        .map((goal) => ({ id: goal.id, title: goal.title }))}
    >
      <p className="subheading mt-2 max-w-xl">Goals you are working on.</p>
      <CreateGoalForm />
    </AskCoach>
  );
}

async function GoalsList() {
  await io();
  const { supabase, userId } = await getSessionUser();

  if (!userId) {
    return <ErrorState>You need to log in.</ErrorState>;
  }

  const { data, error } = await supabase
    .from("goals")
    .select("id, title, target_date, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    return <ErrorState>{error.message}</ErrorState>;
  }

  if (!data || data.length === 0) {
    return <EmptyState>No goals yet, try adding one!</EmptyState>;
  }

  return (
    <ul className="mt-8 flex flex-col gap-3">
      {data.map((goal) => {
        const target = formatDate(goal.target_date);
        const blocked = containsLink(goal.title);
        return (
          <li
            key={goal.id}
            className={
              blocked
                ? "flex items-start justify-between gap-4 rounded-2xl border border-red-400 bg-red-50 px-5 py-4 opacity-60"
                : "flex items-start justify-between gap-4 rounded-2xl border border-secondary/25 bg-background px-5 py-4"
            }
          >
            <div>
              <Link
                href={`/goals/${goal.id}`}
                className="text-lg font-normal tracking-tight text-secondary hover:underline"
              >
                {goal.title}
              </Link>
              {target ? (
                <p className="mt-1 text-sm font-normal text-foreground">
                  Target {target}
                </p>
              ) : null}
              {blocked ? (
                <p className="mt-2 text-sm font-normal text-red-700">
                  This goal cannot be shared because it includes a link.
                </p>
              ) : null}
            </div>
            <DeleteGoalButton id={goal.id} />
          </li>
        );
      })}
    </ul>
  );
}
