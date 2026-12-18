export function LoadingState({ children }: { children: string }) {
  return <p className="mt-8 text-sm text-zinc-500 dark:text-zinc-400">{children}</p>;
}

export function EmptyState({ children }: { children: string }) {
  return (
    <p className="mt-8 rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
      {children}
    </p>
  );
}

export function ErrorState({ children }: { children: string }) {
  return (
    <p className="mt-8 rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
      {children}
    </p>
  );
}
