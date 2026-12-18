import Link from "next/link";
import { LoadingState } from "@/components/async-states";

export default function FeedLoading() {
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
      <LoadingState>Loading feed…</LoadingState>
    </main>
  );
}
