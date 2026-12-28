import Link from "next/link";
import { Github, Twitter } from "lucide-react";
import Pint from "./Pint";

export function Footer() {
  return (
    <footer className="site-foot">
      <div className="wrap flex flex-wrap items-center justify-between gap-5 py-7">
        <Link href="/" className="brand"><Pint className="h-8 -rotate-6" />Split the G</Link>
        <p className="text-sm">© {new Date().getFullYear()} Split the G · Enjoy your pint responsibly.</p>
        <div className="flex gap-4 items-center text-sm font-semibold">
          <a href="mailto:nickr964@gmail.com">Contact</a>
          <a href="https://github.com/nick964" aria-label="GitHub"><Github size={18} /></a>
          <a href="https://x.com/nicky_robby" aria-label="X"><Twitter size={18} /></a>
        </div>
      </div>
    </footer>
  );
}
