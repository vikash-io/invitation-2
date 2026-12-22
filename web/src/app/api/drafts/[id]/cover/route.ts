import { session } from "@/lib/auth";
import { ownDraft } from "@/lib/drafts";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const auth = await session();
  const draft = auth && (await ownDraft(id, auth));
  const index = new URL(req.url).searchParams.get("gallery");
  const name = index === null ? draft?.cover : draft?.gallery[Number(index)];
  if (!auth || !name) return new Response(null, { status: 404 });
  const base = process.env.POCKETBASE_URL + "/api/files/";
  const options = {
    headers: { Authorization: auth.token },
    signal: AbortSignal.timeout(8000),
  };
  const key = await fetch(base + "token", { ...options, method: "POST" });
  if (!key.ok) return new Response(null, { status: 403 });
  const query = new URLSearchParams({ token: (await key.json()).token });
  const res = await fetch(
    base + "weddings/" + id + "/" + encodeURIComponent(name) + "?" + query,
    { ...options, cache: "no-store" },
  );
  if (!res.ok) return new Response(null, { status: 404 });
  return new Response(res.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
