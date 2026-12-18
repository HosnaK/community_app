import { LoadingState } from "@/components/async-states";

export default function GoalsLoading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">My Goals</h1>
      <LoadingState>Loading goals…</LoadingState>
    </main>
  );
}
