"use client";
import { phonePattern } from "@/lib/phone";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Camera, Heart, Users } from "lucide-react";

const notes = {
  signup: "Set up your account to start your invitation.",
  login: "Sign in to manage your invitation and RSVPs.",
  "forgot-password": "We will email you a link to choose a new one.",
  reset: "Choose a new password for your account.",
};

const next = {
  signup: {
    title: "What happens next",
    steps: [
      ["Pick a theme", "Browse the invitation styles and preview one with your names."],
      ["Add your story", "Names, photos and each celebration. It stays private until you publish."],
      ["Share one link", "Send it on WhatsApp. Guests reply to each event and you see who is coming."],
    ],
  },
  login: {
    title: "In your account",
    steps: [
      ["Your weddings", "Edit your invitation and publish it when you are ready."],
      ["RSVPs", "See who is coming to each event, with guest counts and food choices."],
      ["WEDCAMEO", "Run the photo booth at your venue so guests take home a portrait."],
    ],
  },
  "forgot-password": {
    title: "What happens next",
    steps: [
      ["Check your email", "We send a link to the address on your account."],
      ["Choose a new password", "Use at least 12 characters."],
      ["Sign in again", "Your weddings and RSVPs are exactly as you left them."],
    ],
  },
  reset: {
    title: "What happens next",
    steps: [
      ["Choose a new password", "Use at least 12 characters."],
      ["Sign in again", "Use your email and the new password."],
      ["Carry on", "Your weddings and RSVPs are exactly as you left them."],
    ],
  },
} satisfies Record<string, { title: string; steps: [string, string][] }>;

const titles = {
  signup: "Create your account",
  login: "Welcome back",
  "forgot-password": "Forgot your password?",
  reset: "Set a new password",
};

function useSubmit(action: string, initialError: string, initialMessage: string) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState(initialMessage);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (action === "reset")
      data.token =
        new URLSearchParams(location.hash.slice(1)).get("token") || "";
    try {
      const res = await fetch("/api/auth/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) setError(result.error || "Please try again.");
      else if (result.next) location.replace(result.next);
      else setMessage(result.message);
    } catch {
      setError("Connection failed. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return { pending, error, message, submit };
}

export function AuthForm({
  action,
  initialError,
  initialMessage,
  initialNotice,
}: {
  action: keyof typeof titles;
  initialError: string;
  initialMessage: string;
  initialNotice: string;
}) {
  const { pending, error, message, submit } = useSubmit(
    action, initialError, initialMessage,
  );
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const login = action === "login",
    signup = action === "signup";
  // A failed sign-in is about the credentials, so mark both fields.
  const flag = login && error
    ? { "aria-invalid": true as const, "aria-describedby": "auth-error" }
    : {};
  return (
    <main className="auth-page">
      <section className="authbox">
        <h1>{titles[action]}</h1>
        <p className="auth-note">{notes[action]}</p>
        {initialNotice && <p role="status">{initialNotice}</p>}
        {message ? (
          <p role="status">{message}</p>
        ) : (
          <form
            method="post"
            action={"/api/auth/" + action}
            className="grid gap-4"
            onSubmit={submit}
          >
            {action === "reset" && !ready && (
              <p role="status">JavaScript is required to read your password reset link.</p>
            )}
            {signup && (
              <label>
                Full name
                <input
                  required
                  name="name"
                  autoComplete="name"
                  maxLength={100}
                />
              </label>
            )}
            {action !== "reset" && (
              <label>
                Email address
                <input
                  required
                  type="email"
                  name="email"
                  autoComplete="email"
                  {...flag}
                />
              </label>
            )}
            {signup && (
              <label>
                Phone number
                <input
                  required
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+919876543210"
                  pattern={phonePattern}
                  aria-describedby="phone-hint"
                  title="Use 7–15 digits. Spaces, parentheses and hyphens are welcome."
                />
                <small id="phone-hint">Use 7–15 digits. Spaces, parentheses and hyphens are welcome.</small>
              </label>
            )}
            {action !== "forgot-password" && (
              <label>
                Password
                {!login && (
                  <small className="auth-hint" id="password-hint">
                    At least 12 characters
                  </small>
                )}
                <input
                  required
                  type="password"
                  name="password"
                  autoComplete={login ? "current-password" : "new-password"}
                  minLength={login ? 1 : 12}
                  aria-describedby={login ? undefined : "password-hint"}
                  {...flag}
                />
              </label>
            )}
            {(signup || action === "reset") && (
              <label>
                Confirm password
                <input
                  required
                  type="password"
                  name="passwordConfirm"
                  autoComplete="new-password"
                />
              </label>
            )}
            {login && (
              <Link className="justify-self-end" href="/forgot-password">
                Forgot password?
              </Link>
            )}
            {error && (
              <p className="auth-error" id="auth-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary" disabled={pending || (action === "reset" && !ready)}>
              {pending
                ? login
                  ? "Signing in…"
                  : signup
                    ? "Creating account…"
                    : action === "reset"
                      ? "Saving password…"
                      : "Sending link…"
                : login
                  ? "Sign in"
                  : signup
                    ? "Create account"
                    : action === "reset"
                      ? "Save password"
                      : "Send reset link"}
            </button>
          </form>
        )}
        {signup && <p>Read our <Link href="/privacy">Privacy notice</Link> and <Link href="/terms">Terms of use</Link>.</p>}
        <p className="auth-switch">
          {login ? (
            <>
              New to celebratenow? <Link href="/signup">Create an account</Link>
            </>
          ) : signup ? (
            <>
              Already have an account? <Link href="/login">Sign in</Link>
            </>
          ) : (
            <Link href="/login">Back to sign in</Link>
          )}
        </p>
      </section>
      <aside className="auth-next" aria-labelledby="auth-next-title">
        <h2 id="auth-next-title">{next[action].title}</h2>
        {login ? (
          <ul>
            {next.login.steps.map(([title, text], i) => {
              const Icon = [Heart, Users, Camera][i];
              return (
                <li key={title}>
                  <i aria-hidden="true">
                    <Icon size={16} />
                  </i>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <ol>
            {next[action].steps.map(([title, text]) => (
              <li key={title}>
                <strong>{title}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </main>
  );
}
