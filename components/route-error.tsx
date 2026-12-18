"use client";

import { ErrorState } from "@/components/async-states";

export function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
      <ErrorState>{error.message || "Please try again."}</ErrorState>
      <button
        type="button"
        onClick={reset}
        className="mt-4 w-fit rounded-full bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
      >
        Try again
      </button>
    </main>
  );
}
