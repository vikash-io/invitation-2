import "server-only";

const policies = {
  login: { seconds: 60, perKey: 10, total: 600 },
  signup: { seconds: 600, perKey: 5, total: 300 },
  "forgot-password": { seconds: 900, perKey: 3, total: 300 },
  verification: { seconds: 900, perKey: 3, total: 300 },
  rsvp: { seconds: 60, perKey: 120, total: 2400 },
} as const;

type Action = keyof typeof policies;
type Window = { end: number; total: number; counts: Map<string, number> };
const runtime = globalThis as typeof globalThis & { weddingLimits?: Map<Action, Window> };
const windows = runtime.weddingLimits ??= new Map<Action, Window>();

// Each process keeps at most one bounded window per action. Account limits
// use normalized email; RSVP limits use the wedding slug.
export function limitRequest(action: Action, key: string, native = false) {
  const policy = policies[action];
  const now = Date.now();
  let window = windows.get(action);
  if (!window || now >= window.end) {
    window = { end: now + policy.seconds * 1000, total: 0, counts: new Map() };
    windows.set(action, window);
  }
  const count = window.counts.get(key) ?? 0;
  if (count >= policy.perKey || window.total >= policy.total) {
    const message = "Too many requests. Please try again later.";
    const init = {
      status: 429,
      headers: { "Retry-After": String(Math.ceil((window.end - now) / 1000)), "Cache-Control": "no-store" },
    };
    return native ? new Response(message, init) : Response.json({ error: message }, init);
  }
  window.counts.set(key, count + 1);
  window.total++;
  return null;
}
