"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { forwardRef, useImperativeHandle, useRef } from "react";

export type TurnstileWidgetHandle = {
  reset: () => void;
};

export const TurnstileWidget = forwardRef<
  TurnstileWidgetHandle,
  { onToken: (token: string | null) => void }
>(function TurnstileWidget({ onToken }, ref) {
  const widgetRef = useRef<TurnstileInstance>(undefined);

  useImperativeHandle(ref, () => ({
    reset() {
      widgetRef.current?.reset();
    },
  }));

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) {
    return (
      <p className="text-sm text-red-600 dark:text-red-400">
        Security check is unavailable.
      </p>
    );
  }

  return (
    <Turnstile
      ref={widgetRef}
      siteKey={siteKey}
      onSuccess={(token) => onToken(token)}
      onExpire={() => onToken(null)}
      onError={() => onToken(null)}
    />
  );
});
