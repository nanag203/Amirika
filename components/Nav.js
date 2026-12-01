"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HIDDEN = ["/", "/login", "/track"];

export default function Nav() {
  const path = usePathname();
  if (HIDDEN.includes(path)) return null;

  const item = (href, label, icon) => (
    <Link href={href} className={`nav-item ${path.startsWith(href) ? "active" : ""}`}>
      <span className="nav-icon">{icon}</span>
      <span>{label}</span>
    </Link>
  );

  return (
    <nav className="nav">
      {item("/dashboard", "Home", "🏠")}
      <Link href="/track" className="nav-start" aria-label="Start activity">
        ▶
      </Link>
      {item("/profile", "Me", "👤")}
    </nav>
  );
}
