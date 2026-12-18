export function LoadingState({ children }: { children: string }) {
  return <p className="mt-8 text-sm font-normal text-secondary">{children}</p>;
}

export function EmptyState({ children }: { children: string }) {
  return (
    <p className="mt-8 rounded-2xl border border-dashed border-secondary/40 px-6 py-12 font-normal text-foreground">
      {children}
    </p>
  );
}

export function ErrorState({ children }: { children: string }) {
  return (
    <p className="mt-8 rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700">
      {children}
    </p>
  );
}
