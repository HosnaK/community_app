import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { HeaderNav } from "@/components/header-nav";

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href="/feed" className="text-base font-semibold tracking-tight">
          Goals Community
        </Link>
        <Suspense fallback={<HeaderNav email={null} />}>
          <SignedInNav />
        </Suspense>
      </div>
    </header>
  );
}

async function SignedInNav() {
  const email = await currentEmail();
  return <HeaderNav email={email} />;
}

async function currentEmail() {
  await io();
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const email = data?.claims.email;
    return typeof email === "string" ? email : null;
  } catch {
    return null;
  }
}
