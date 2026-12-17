export default function FeedPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Feed</h1>
      <p className="mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">
        People share goals, post how it is going, and cheer each other on.
      </p>
      <section className="mt-8 rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        No progress updates yet.
      </section>
    </main>
  );
}
