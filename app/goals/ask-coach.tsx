"use client";

import { useRef, useState, type ReactNode } from "react";

type Reply = {
  next_step: string;
  tip: string;
};

const buttonClass =
  "shrink-0 bg-accent px-4 py-2 text-sm font-light text-foreground disabled:opacity-60";

const fieldClass =
  "rounded-lg border border-secondary/40 bg-background px-3 py-2 text-foreground outline-none focus:border-secondary";

export function AskCoach({
  remaining,
  goals,
  children,
}: {
  remaining: number;
  goals: { id: string; title: string }[];
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [left, setLeft] = useState(remaining);
  const [reply, setReply] = useState<Reply | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [question, setQuestion] = useState("");
  const [goalId, setGoalId] = useState("");

  function openDialog() {
    setError(null);
    setQuestion("");
    setGoalId("");
    dialogRef.current?.showModal();
  }

  async function ask() {
    const trimmed = question.trim();
    if (!trimmed) return;

    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, goalId: goalId || null }),
      });
      const body = (await response.json()) as {
        error?: string;
        next_step?: string;
        tip?: string;
        remaining?: number;
      };

      if (response.status === 429 && body.error === "daily_limit") {
        setLeft(0);
        const message = "You've used all 10 coach tips for today. A new set is here tomorrow.";
        setNotice(message);
        setError(message);
        return;
      }

      if (!response.ok || typeof body.next_step !== "string" || typeof body.tip !== "string") {
        setError(body.error ?? "The coach could not answer just now. Try again in a moment.");
        return;
      }

      setReply({ next_step: body.next_step, tip: body.tip });
      if (typeof body.remaining === "number") setLeft(body.remaining);
      dialogRef.current?.close();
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
          onClick={openDialog}
          disabled={left <= 0}
          className={buttonClass}
        >
          Ask my AI coach
        </button>
      </div>
      <dialog
        ref={dialogRef}
        className="fixed top-1/2 left-1/2 m-0 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 border border-secondary/30 bg-background p-6 text-foreground backdrop:bg-foreground/40"
      >
        <h2 className="text-lg font-normal tracking-tight text-secondary">Ask my AI coach</h2>
        <label className="mt-4 flex flex-col gap-1.5 text-sm" htmlFor="coach-question">
          Your question
          <textarea
            id="coach-question"
            rows={4}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="mt-4 flex flex-col gap-1.5 text-sm" htmlFor="coach-goal">
          About a goal (optional)
          <select
            id="coach-goal"
            value={goalId}
            onChange={(event) => setGoalId(event.target.value)}
            className={fieldClass}
          >
            <option value="">Any of my goals</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}
              </option>
            ))}
          </select>
        </label>
        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => void ask()}
            disabled={pending || !question.trim()}
            className={buttonClass}
          >
            {pending ? "Asking…" : "Ask"}
          </button>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={pending}
            className="px-4 py-2 text-sm font-light text-secondary disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </dialog>
      {children}
      <p className="mt-8 text-sm font-normal text-foreground">
        {left} of 10 coach tips left today
      </p>
      {notice ? <p className="mt-3 text-sm font-normal">{notice}</p> : null}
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
