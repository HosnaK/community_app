"use client";

import { useState, type ReactNode } from "react";

type Reply = {
  next_step: string;
  tip: string;
};

const buttonClass =
  "shrink-0 bg-accent px-4 py-2 text-sm font-light text-foreground disabled:opacity-60";

export function AskCoach({
  remaining,
  children,
}: {
  remaining: number;
  children: ReactNode;
}) {
  const [left, setLeft] = useState(remaining);
  const [reply, setReply] = useState<Reply | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/coach", { method: "POST" });
      const body = (await response.json()) as {
        error?: string;
        next_step?: string;
        tip?: string;
        remaining?: number;
      };

      if (response.status === 429 && body.error === "daily_limit") {
        setLeft(0);
        setNotice("You've used all 10 coach tips for today. A new set is here tomorrow.");
        return;
      }

      if (!response.ok || typeof body.next_step !== "string" || typeof body.tip !== "string") {
        setError(body.error ?? "The coach could not answer just now. Try again in a moment.");
        return;
      }

      setReply({ next_step: body.next_step, tip: body.tip });
      if (typeof body.remaining === "number") setLeft(body.remaining);
    } catch {
      setError("The coach could not answer just now. Try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">My Goals</h1>
        <button
          type="button"
          onClick={onClick}
          disabled={pending || left <= 0}
          className={buttonClass}
        >
          {pending ? "Asking…" : "Ask my AI coach"}
        </button>
      </div>
      {children}
      <p className="mt-8 text-sm font-normal text-foreground">
        {left} of 10 coach tips left today
      </p>
      {notice ? <p className="mt-3 text-sm font-normal">{notice}</p> : null}
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {reply ? (
        <article className="mt-4 rounded-2xl border border-secondary/25 bg-background px-5 py-4">
          <h2 className="text-lg font-normal tracking-tight text-secondary">Next step</h2>
          <p className="mt-1 font-normal">{reply.next_step}</p>
          <h2 className="mt-4 text-lg font-normal tracking-tight text-secondary">Tip</h2>
          <p className="mt-1 font-normal">{reply.tip}</p>
        </article>
      ) : null}
    </>
  );
}
