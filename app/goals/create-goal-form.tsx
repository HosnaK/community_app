"use client";

import { useActionState, useEffect, useRef } from "react";
import { createGoal } from "@/app/goals/actions";

const fieldClass =
  "rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-100";

export function CreateGoalForm() {
  const [state, action, pending] = useActionState(createGoal, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="mt-8 flex max-w-lg flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        Title
        <input name="title" required className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        Target date
        <input name="targetDate" type="date" className={fieldClass} />
      </label>
      {state?.error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-full bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "Adding…" : "Add goal"}
      </button>
    </form>
  );
}
