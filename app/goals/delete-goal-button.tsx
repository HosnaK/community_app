"use client";

import { useActionState } from "react";
import { deleteGoal } from "@/app/goals/actions";

export function DeleteGoalButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(deleteGoal, null);

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm("Delete this goal?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      {state?.error ? (
        <p className="mb-2 text-sm text-red-600 dark:text-red-400">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 disabled:opacity-60 dark:text-zinc-300 dark:hover:bg-zinc-900"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
    </form>
  );
}
