import { appOrigin } from "@/lib/app-origin";
import { limitRequest } from "@/lib/request-limit";
import { cookies } from "next/headers";
import { accountFeedback, accountSuccess, type FeedbackCode } from "@/lib/account-feedback";
import { normalizePhone } from "@/lib/phone";
import { normalizeEmail } from "@/lib/email";
import {
  cookieName,
  destination,
  pb,
  sameOrigin,
  type Session,
} from "@/lib/auth";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ action: string }> },
) {
  const { action } = await ctx.params;
  const formEncoding = "application/x-www-form-urlencoded";
  const native = req.headers.get("content-type")?.split(";")[0] === formEncoding;
  if (!sameOrigin(req, native ? formEncoding : "application/json"))
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (native && !Object.hasOwn(accountSuccess, action))
    return Response.json({ error: "Unknown form." }, { status: 404 });

  // A native POST returns to the branded page with a fixed feedback code.
  // Always use the configured public origin, including behind a reverse proxy.
  function redirectTo(path: string) {
    return Response.redirect(new URL(path, appOrigin()), 303);
  }
  function feedback(code: FeedbackCode, status = 200) {
    if (native) return redirectTo("/" + action + "?result=" + code);
    const message = accountFeedback[code];
    return Response.json(status >= 400 ? { error: message } : { message }, { status });
  }
  const jar = await cookies();
  if (action === "logout") {
    const token = jar.get(cookieName)?.value;
    jar.delete(cookieName);
    if (token) {
      try {
        const res = await fetch(process.env.POCKETBASE_URL + "/api/wedconnect/logout", {
          method: "POST",
          headers: { Authorization: token },
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) throw new Error("Revocation failed");
      } catch {
        return Response.json({ next: "/login?result=logout-unavailable", error: accountFeedback["logout-unavailable"] }, { status: 503 });
      }
    }
    return Response.json({ next: "/login" });
  }
  const data = native
    ? await req.formData().then(form => Object.fromEntries(form)).catch(() => null)
    : await req.json().catch(() => null);
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    Object.values(data).some((x) => typeof x !== "string") ||
    "role" in data ||
    "active" in data
  )
    return feedback("invalid", 400);
  const { password, passwordConfirm, token } = data;
  const email = normalizeEmail(data.email);
  if (action !== "reset" && !email)
    return feedback("email", 400);
  if (email && (action === "login" || action === "signup" || action === "forgot-password")) {
    const limited = limitRequest(action, email, native);
    if (limited) return limited;
  }
  try {
    if (action === "forgot-password") {
      const res = await pb("users/request-password-reset", { email });
      if (res.status >= 500) return feedback("try-later", 503);
      return feedback("reset-sent");
    }
    if (action === "login") {
      if (!password) return feedback("password", 400);
      const res = await pb("users/auth-with-password", {
        identity: email,
        password,
      });
      const denied = () =>
        feedback("denied", 401);
      if (!res.ok) return denied();
      const auth: Session = await res.json();
      const next = destination(auth.record);
      if (!next) return denied();
      jar.set(cookieName, auth.token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 3600,
      });
      return native ? redirectTo(next) : Response.json({ next });
    }
    if (!password || password.length < 12 || password !== passwordConfirm)
      return feedback("password-match", 400);
    if (action === "reset") {
      const res = await pb("users/confirm-password-reset", {
        token,
        password,
        passwordConfirm,
      });
      if (!res.ok)
        return feedback("expired", 400);
      jar.delete(cookieName);
      return feedback("password-changed");
    }
    if (action !== "signup") return feedback("unknown", 404);
    const name = data.name?.trim(),
      phone = normalizePhone(data.phone);
    if (!name || name.length > 100 || !phone)
      return feedback("details", 400);
    const res = await pb("users/records", {
      email,
      password,
      passwordConfirm,
      name,
      phone,
      role: "couple",
      active: true,
    });
    if (!res.ok)
      return feedback("signup-failed", 400);
    try {
      const sent = await pb("users/request-verification", { email });
      if (!sent.ok) return feedback("created-resend");
    } catch {
      return feedback("created-resend");
    }
    return feedback("created");
  } catch {
    return feedback("unavailable", 503);
  }
}
