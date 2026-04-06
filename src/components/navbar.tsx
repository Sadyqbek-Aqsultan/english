"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getCurrentUser, signOutEverywhere } from "@/lib/storage";

const links = [
  { href: "/", label: "Home" },
  { href: "/decks", label: "Decks" },
  { href: "/study", label: "Study" },
  { href: "/quiz", label: "Quiz" },
  { href: "/progress", label: "Progress" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = getCurrentUser();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-5">
          <Link href="/" className="text-lg font-semibold text-zinc-900">
            WordSprint
          </Link>
          <nav className="flex flex-wrap gap-2 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded px-2 py-1 ${
                  pathname === link.href ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-zinc-600">{user?.email ?? "Guest"}</span>
          {user ? (
            <button
              onClick={async () => {
                await signOutEverywhere();
                router.push("/login");
              }}
              className="rounded border border-zinc-300 px-2 py-1 text-zinc-700 hover:bg-zinc-100"
            >
              Log out
            </button>
          ) : (
            <Link href="/login" className="rounded border border-zinc-300 px-2 py-1 text-zinc-700 hover:bg-zinc-100">
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
