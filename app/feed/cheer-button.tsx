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
        data-testid="cheer-button"
        onClick={onClick}
        disabled={pending}
        aria-pressed={currentCheered}
        className={
          currentCheered
            ? "rounded-full bg-accent px-3 py-1.5 text-sm font-light text-foreground disabled:opacity-60"
            : "rounded-full border border-secondary px-3 py-1.5 text-sm font-light text-secondary disabled:opacity-60"
        }
      >
        {pending ? "Saving…" : currentCheered ? "Cheered" : "Cheer"} {currentCount}
      </button>
      {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
