"use client";

import { usePathname } from "next/navigation";

export function ActiveLink({ href }: { href: string }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);
  return isActive ? <span data-active="" hidden /> : null;
}
