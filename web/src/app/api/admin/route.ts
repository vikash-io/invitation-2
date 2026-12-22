import { session, sameOrigin, pb } from "@/lib/auth";
import { z } from "zod";

const change = z.strictObject({
  id: z.string().regex(/^[a-z0-9]{15}$/),
  active: z.boolean(),
});
export async function POST(req: Request) {
  const auth = await session();
  if (!sameOrigin(req) || auth?.record.role !== "super_user")
    return new Response(null, { status: 403 });
  const input = change.safeParse(await req.json().catch(() => null));
  if (!input.success || input.data.id === auth.record.id)
    return new Response(null, { status: 400 });
  const res = await pb(
    "users/records/" + input.data.id,
    { active: input.data.active },
    auth.token,
    "PATCH",
  );
  return new Response(null, { status: res.ok ? 204 : res.status });
}
