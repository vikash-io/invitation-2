import { appOrigin } from "@/lib/app-origin";
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type Account = {
  id: string;
  active: boolean;
  verified: boolean;
  email: string;
  role: "couple" | "super_user";
  name: string;
};
export type Session = { token: string; record: Account };
export const cookieName = "wed_session";

export async function pb(
  path: string,
  body?: object,
  token = "",
  method = body ? "POST" : "GET",
) {
  return fetch(process.env.POCKETBASE_URL + "/api/collections/" + path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: token },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify(body),
  });
}

export function destination(user: Account) {
  if (!user?.active) return null;
  return user.role === "super_user"
    ? "/admin"
    : user.role === "couple"
      ? "/dashboard"
      : null;
}

export async function session(): Promise<Session | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const res = await pb("users/auth-refresh", {}, token);
    if (res.ok) {
      const data: Session = await res.json();
      if (destination(data.record)) return data;
    }
  } catch {
    /* Fail closed if the auth service is down. */
  }
  return null;
}

export async function requireRole(role: Account["role"]) {
  const current = await session();
  if (!current) redirect("/login");
  if (current.record.role !== role) redirect(destination(current.record)!);
  return current.record;
}

export function sameOrigin(request: Request, contentType = "application/json") {
  return (
    request.headers.get("origin") === appOrigin() &&
    request.headers.get("content-type")?.split(";")[0] === contentType
  );
}
