"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { login, type AuthFormState } from "@/app/auth/actions";
import { captchaEnabled } from "@/lib/captcha";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/component/TurnstileWidget";

const fieldClass =
  "rounded-lg border border-secondary/40 bg-background px-3 py-2 text-foreground outline-none focus:border-secondary";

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
      {captchaEnabled ? (
        <input type="hidden" name="captchaToken" value={token ?? ""} />
      ) : null}
      {state?.error ? (
        <p className="text-sm text-red-700">{state.error}</p>
      ) : null}
      {captchaEnabled ? <TurnstileWidget ref={widgetRef} onToken={setToken} /> : null}
      <button
        type="submit"
        disabled={pending || (captchaEnabled && !token)}
        className="w-fit rounded-full bg-secondary px-4 py-2 text-sm font-light text-white disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Log in"}
      </button>
      <p className="text-sm font-normal">
        <Link href="/forgot-password" className="font-normal text-secondary">
          Forgot password?
        </Link>
      </p>
      <p className="text-sm font-normal">
        New here?{" "}
        <Link href="/signup" className="font-normal text-secondary">
          Create an account
        </Link>
      </p>
    </form>
  );
}
