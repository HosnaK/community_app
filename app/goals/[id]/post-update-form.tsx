"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function PostUpdateForm({ goalId }: { goalId: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goalId, text }),
      });
      const body = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(body.error ?? "Could not post the update.");
        return;
      }

      setText("");
      router.refresh();
    } catch {
      setError("Could not post the update.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm" htmlFor="update">
        Post update
        <textarea
          id="update"
          name="text"
          required
          rows={4}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="rounded-lg border border-secondary/40 bg-background px-3 py-2 text-foreground outline-none focus:border-secondary"
        />
      </label>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-full bg-secondary px-4 py-2 text-sm font-light text-white disabled:opacity-60"
      >
        {pending ? "Posting…" : "Post update"}
      </button>
    </form>
  );
}
