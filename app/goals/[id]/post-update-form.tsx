"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function PostUpdateForm({ goalId }: { goalId: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<{ text: string; reason: string } | null>(null);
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
      const body = (await response.json()) as { error?: string; status?: string };

      if (!response.ok) {
        const message = body.error ?? "Could not post the update.";
        setError(message);
        if (body.status === "block") {
          setBlocked({ text, reason: message });
        }
        if (body.status === "review") {
          setBlocked(null);
          setText("");
          router.refresh();
        }
        return;
      }
      setBlocked(null);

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
      {blocked ? (
        <article className="rounded-2xl border border-red-400 bg-red-50 px-5 py-4 opacity-60">
          <p className="whitespace-pre-wrap">{blocked.text}</p>
          <p className="mt-2 text-sm font-normal text-red-700">{blocked.reason}</p>
        </article>
      ) : null}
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
