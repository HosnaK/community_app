import { Suspense } from "react";
import Link from "next/link";
import { logout } from "@/app/auth/actions";
import { ActiveLink } from "@/components/active-link";

const links = [
  { href: "/feed", label: "Feed" },
  { href: "/goals", label: "My Goals" },
] as const;

const linkClass =
  "rounded-full px-3 py-1.5 font-light text-white hover:bg-white/15 has-data-active:bg-accent has-data-active:text-foreground has-data-active:hover:bg-accent";

export function HeaderNav({ email }: { email: string | null }) {
  return (
    <nav className="flex flex-wrap items-center gap-1 text-sm">
      {links.map((link) => (
        <NavLink key={link.href} href={link.href} label={link.label} />
      ))}
      {email ? (
        <>
          <span className="max-w-48 truncate px-3 font-normal text-white">
            {email}
          </span>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-full px-3 py-1.5 font-light text-white hover:bg-white/15"
            >
              Log out
            </button>
          </form>
        </>
      ) : (
        <>
          <NavLink href="/login" label="Login" />
          <NavLink href="/signup" label="Sign up" />
        </>
      )}
    </nav>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={linkClass}>
      {label}
      <Suspense fallback={null}>
        <ActiveLink href={href} />
      </Suspense>
    </Link>
  );
}
