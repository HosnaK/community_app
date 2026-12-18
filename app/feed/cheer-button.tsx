"use client";

import { useState, useTransition } from "react";
import { toggleCheer } from "@/app/feed/actions";

export function CheerButton({
  updateId,
  count,
  cheered,
}: {
  updateId: string;
  count: number;
  cheered: boolean;
}) {
  const [currentCount, setCurrentCount] = useState(count);
  const [currentCheered, setCurrentCheered] = useState(cheered);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onClick() {
    const nextCheered = !currentCheered;
    const nextCount = currentCount + (nextCheered ? 1 : -1);
    setCurrentCheered(nextCheered);
    setCurrentCount(nextCount);
    setError(null);

    startTransition(async () => {
      const result = await toggleCheer(updateId);
      if (result.error) {
        setCurrentCheered(currentCheered);
        setCurrentCount(count);
        setError(result.error);
      }
    });
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-pressed={currentCheered}
        className={
          currentCheered
            ? "rounded-full bg-zinc-900 px-3 py-1.5 text-sm text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
            : "rounded-full border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-200"
        }
      >
        {pending ? "Saving…" : currentCheered ? "Cheered" : "Cheer"} {currentCount}
      </button>
      {error ? <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}
