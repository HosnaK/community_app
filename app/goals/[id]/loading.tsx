import { LoadingState } from "@/components/async-states";

export default function GoalLoading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <LoadingState>Loading goal…</LoadingState>
    </main>
  );
}
