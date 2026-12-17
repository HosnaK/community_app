export default function MyGoalsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">My Goals</h1>
      <p className="mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">
        Goals you are working on, with room to post an update and ask the coach
        for a tip.
      </p>
      <section className="mt-8 rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        You have not added a goal yet.
      </section>
    </main>
  );
}
