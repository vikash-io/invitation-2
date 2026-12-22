"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Verify() {
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setToken(new URLSearchParams(location.hash.slice(1)).get("token") || "");
  }, []);
  async function submit() {
    setBusy(true);
    try {
      const res = await fetch("/api/verification", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(token ? { action: "confirm", token } : { action: "resend" }),
      });
      if (res.ok && token) history.replaceState(null, "", "/verify");
      setDone(res.ok);
      setMessage(res.ok ? (token ? "Email verified. You can now publish your invitation." : "Check your inbox for a verification link.")
        : res.status === 401 ? "Sign in to request another verification email."
        : res.status === 400 ? "This link is invalid or expired. Request a new email from your dashboard."
        : res.status === 429 ? "Please wait before requesting another email." : "Verification is unavailable. Please try again.");
    } catch {
      setMessage("Connection failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="auth-page"><section className="authbox">
    <h1>Verify your email</h1>
    {!done && <button className="primary" disabled={busy || token === null} onClick={submit}>{token ? "Confirm email address" : "Send verification email"}</button>}
    <p role="status">{message}</p><Link href="/dashboard">Return to dashboard</Link>
  </section></main>;
}
