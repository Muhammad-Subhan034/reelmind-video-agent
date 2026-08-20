"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/watch", label: "Watch" },
  { href: "/methodology", label: "Methodology" },
  { href: "/evals", label: "Evals" },
  { href: "/history", label: "History" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-paper/10 bg-reel/97">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          data-cursor-hover
          className="font-display text-lg font-extrabold uppercase tracking-tight text-paper"
        >
          Reelmind
        </Link>
        <nav className="flex items-center gap-1 font-mono text-[13px] uppercase tracking-wide">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                data-cursor-hover
                className={`rounded-sm px-3 py-1.5 transition-colors ${
                  active ? "bg-marker text-reel" : "nav-link text-dim hover:bg-reel-raised"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
