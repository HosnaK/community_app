import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { CreateGoalForm } from "@/app/goals/create-goal-form";
import { DeleteGoalButton } from "@/app/goals/delete-goal-button";
import { EmptyState, ErrorState, LoadingState } from "@/components/async-states";
import { formatDate } from "@/lib/dates";
import { getSessionUser } from "@/lib/session";

export default function MyGoalsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">My Goals</h1>
      <p className="mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">
        Goals you are working on.
      </p>
      <CreateGoalForm />
      <Suspense fallback={<LoadingState>Loading goals…</LoadingState>}>
        <GoalsList />
      </Suspense>
    </main>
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
        return (
          <li
            key={goal.id}
            className="flex items-start justify-between gap-4 rounded-2xl border border-zinc-200 px-5 py-4 dark:border-zinc-800"
          >
            <div>
              <Link
                href={`/goals/${goal.id}`}
                className="text-lg font-medium tracking-tight hover:underline"
              >
                {goal.title}
              </Link>
              {target ? (
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  Target {target}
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
