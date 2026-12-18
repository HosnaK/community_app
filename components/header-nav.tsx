"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/auth/actions";

const links = [
  { href: "/feed", label: "Feed" },
  { href: "/goals", label: "My Goals" },
] as const;

export function HeaderNav({ email }: { email: string | null }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap items-center gap-1 text-sm">
      {links.map((link) => {
        const active =
          pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              active
                ? "rounded-full bg-zinc-900 px-3 py-1.5 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "rounded-full px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
            }
            aria-current={active ? "page" : undefined}
          >
            {link.label}
          </Link>
        );
      })}
      {email ? (
        <>
          <span className="max-w-48 truncate px-3 text-zinc-600 dark:text-zinc-300">
            {email}
          </span>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-full px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Log out
            </button>
          </form>
        </>
      ) : (
        <>
          <AuthLink href="/login" pathname={pathname} label="Login" />
          <AuthLink href="/signup" pathname={pathname} label="Sign up" />
        </>
      )}
    </nav>
  );
}

function AuthLink({
  href,
  pathname,
  label,
}: {
  href: string;
  pathname: string;
  label: string;
}) {
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={
        active
          ? "rounded-full bg-zinc-900 px-3 py-1.5 text-white dark:bg-zinc-100 dark:text-zinc-900"
          : "rounded-full px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
      }
      aria-current={active ? "page" : undefined}
    >
      {label}
    </Link>
  );
}
