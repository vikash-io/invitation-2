import { pb, sameOrigin, session } from "@/lib/auth";
import { limitRequest } from "@/lib/request-limit";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  const data = await req.json().catch(() => null);
  try {
    if (data?.action === "confirm" && typeof data.token === "string" && data.token.length <= 4096) {
      const res = await pb("users/confirm-verification", { token: data.token });
      return new Response(null, { status: res.ok ? 204 : res.status >= 500 ? 503 : 400 });
    }
    if (data?.action !== "resend") return new Response(null, { status: 400 });
    const auth = await session();
    if (!auth) return new Response(null, { status: 401 });
    if (auth.record.verified) return new Response(null, { status: 204 });
    const limited = limitRequest("verification", auth.record.id);
    if (limited) return limited;
    const res = await pb("users/request-verification", { email: auth.record.email });
    return new Response(null, { status: res.ok ? 204 : res.status === 429 ? 429 : 503 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
