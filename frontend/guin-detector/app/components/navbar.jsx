"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Trophy, MapPin, ScanLine, UserRound } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import Pint from "./Pint";

const links = [
  { href: "/scan", label: "Scan a pint", icon: ScanLine },
  { href: "/crawl/rankings", label: "Daily Champs", icon: Trophy },
  { href: "/bar-wall", label: "Bar Wall", icon: MapPin },
];

export function Navbar() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const path = usePathname();

  return (
    <header className="site-head" onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
      <div className="wrap nav-bar">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <Pint className="h-10 -rotate-6" />Split the G
        </Link>
        <nav aria-label="Main" id="nav-links" className={open ? "nav-links is-open" : "nav-links"}>
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={href === path ? "page" : undefined} onClick={() => setOpen(false)}>
              <Icon size={17} />{label}
            </Link>
          ))}
          {session && <Link href="/profile" aria-current={path === "/profile" ? "page" : undefined}
            onClick={() => setOpen(false)}><UserRound size={17} />Profile</Link>}
        </nav>
        <div className="flex items-center gap-3">
          {status === "loading" ? <span className="w-20" /> : session ? (
            <button className="nav-auth" onClick={() => signOut()}>Log out</button>
          ) : (
            <Link href="/auth/signin" className="nav-auth" onClick={() => setOpen(false)}>Sign in</Link>
          )}
          <button type="button" className="md:hidden p-2 -mr-2" aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
