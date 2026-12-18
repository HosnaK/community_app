"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { signup, type AuthFormState } from "@/app/auth/actions";
import { captchaEnabled } from "@/lib/captcha";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/component/TurnstileWidget";

const fieldClass =
  "rounded-lg border border-secondary/40 bg-background px-3 py-2 text-foreground outline-none focus:border-secondary";

export function SignupForm() {
  const [token, setToken] = useState<string | null>(null);
  const widgetRef = useRef<TurnstileWidgetHandle>(null);
  const [state, action, pending] = useActionState(
    async (previous: AuthFormState, formData: FormData) => {
      const result = await signup(previous, formData);
      widgetRef.current?.reset();
      setToken(null);
      return result;
    },
    null,
  );

  if (state?.checkEmail) {
    return <p className="mt-8 max-w-md text-lg">Please check your email</p>;
  }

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
          autoComplete="new-password"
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
        {pending ? "Creating account…" : "Sign up"}
      </button>
      <p className="text-sm font-normal">
        Already have an account?{" "}
        <Link href="/login" className="font-normal text-secondary">
          Log in
        </Link>
      </p>
    </form>
  );
}
