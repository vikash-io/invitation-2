"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Camera, Heart, LayoutDashboard, LogOut } from "lucide-react";

export function Brand({ size = 40 }: { size?: number }) {
  return (
    <Link className="shell-brand" href="/" aria-label="celebratenow home">
      <svg
        width={size * 1.18}
        height={size}
        viewBox="0 0 50 42"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        aria-hidden="true"
      >
        <circle cx="16" cy="24" r="13.8" />
        <circle cx="33" cy="24" r="13.8" />
        <path
          d="m10 7 3-4h6l3 4-6 4zM10 7h12M14 3l2 7 2-7M39 1v8M35 5h8"
          strokeWidth="1.3"
        />
      </svg>
      <span>celebratenow</span>
    </Link>
  );
}

function SignOut() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function leave() {
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const result = await res.json();
      if (res.status === 503 && result.next === "/login?result=logout-unavailable") location.replace(result.next);
      else if (!res.ok) setError(result.error || "Please try again.");
      else location.replace(result.next || "/login");
    } catch {
      setError("Connection failed. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <span className="shell-signout">
      <button
        type="button"
        className="shell-ghost"
        onClick={leave}
        disabled={pending}
        title="Signs you out on all devices"
        aria-label="Sign out on all devices"
      >
        <LogOut size={16} />
        <span>{pending ? "Signing out…" : "Sign out"}</span>
      </button>
      {error && <small role="alert">{error}</small>}
    </span>
  );
}

const auth = ["/login", "/signup", "/forgot-password", "/reset"];

export function SiteHeader() {
  const path = usePathname() || "/";
  const couple = path.startsWith("/dashboard");
  const admin = path.startsWith("/admin");
  const current = (href: string, exact = true) =>
    (exact ? path === href : path.startsWith(href)) ? "page" : undefined;
  return (
    <header className="site-header">
      <Brand />
      <nav aria-label="Account">
        {couple && (
          <>
            <Link href="/dashboard" aria-current={current("/dashboard")}>
              <Heart size={16} />
              <span>Weddings</span>
            </Link>
            <Link
              href="/dashboard/booth"
              aria-current={current("/dashboard/booth", false)}
            >
              <Camera size={16} />
              <span>WEDCAMEO</span>
            </Link>
            <SignOut />
          </>
        )}
        {admin && (
          <>
            <Link href="/admin" aria-current={current("/admin", false)}>
              <LayoutDashboard size={16} />
              <span>Overview</span>
            </Link>
            <SignOut />
          </>
        )}
        {!couple && !admin && (
          <>
            <Link className="shell-wide" href="/#demos">
              Themes
            </Link>
            {path !== "/login" && (
              <Link href="/login" aria-current={current("/login")}>
                Sign in
              </Link>
            )}
            {!auth.slice(1).includes(path) && (
              <Link className="shell-pill" href="/signup">
                Get started <ArrowUpRight size={15} />
              </Link>
            )}
          </>
        )}
      </nav>
    </header>
  );
}
