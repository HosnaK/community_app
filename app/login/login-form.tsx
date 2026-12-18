"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { login, type AuthFormState } from "@/app/auth/actions";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/component/TurnstileWidget";

const fieldClass =
  "rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-100";

export function LoginForm() {
  const [token, setToken] = useState<string | null>(null);
  const widgetRef = useRef<TurnstileWidgetHandle>(null);
  const [state, action, pending] = useActionState(
    async (previous: AuthFormState, formData: FormData) => {
      const result = await login(previous, formData);
      widgetRef.current?.reset();
      setToken(null);
      return result;
    },
    null,
  );

  return (
    <form action={action} className="mt-8 flex w-full max-w-sm flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className={fieldClass}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={6}
          className={fieldClass}
        />
      </label>
      <input type="hidden" name="captchaToken" value={token ?? ""} />
      {state?.error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
      ) : null}
      <TurnstileWidget ref={widgetRef} onToken={setToken} />
      <button
        type="submit"
        disabled={pending || !token}
        className="w-fit rounded-full bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "Signing in…" : "Log in"}
      </button>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        <Link href="/forgot-password" className="font-medium text-zinc-950 dark:text-zinc-50">
          Forgot password?
        </Link>
      </p>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        New here?{" "}
        <Link href="/signup" className="font-medium text-zinc-950 dark:text-zinc-50">
          Create an account
        </Link>
      </p>
    </form>
  );
}
