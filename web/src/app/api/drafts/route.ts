import { appOrigin } from "@/lib/app-origin";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { session } from "@/lib/auth";
import { schema, serialize } from "@/lib/drafts";

const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const maxBody = 6 * 1024 * 1024;

// Cap the actual bytes, including chunked uploads, before parsing multipart data.
async function readForm(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  let total = 0;
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBody) {
      await reader.cancel();
      return null;
    }
    chunks.push(new Uint8Array(value));
  }
  return new Response(new Blob(chunks), {
    headers: { "Content-Type": req.headers.get("content-type")! },
  }).formData();
}

export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== appOrigin() ||
    !req.headers.get("content-type")?.startsWith("multipart/form-data;")
  )
    return fail("Invalid request origin or format.", 403);
  const auth = await session();
  if (!auth || auth.record.role !== "couple")
    return fail("Sign in again as a couple to save.", 401);
  let form;
  try {
    form = await readForm(req);
  } catch {
    return fail("Invalid upload.");
  }
  if (!form) return fail("The upload is too large.", 413);
  if (form.has("editingAccount") && form.get("editingAccount") !== auth.record.id)
    return fail("Sign back in with the account that opened this draft.", 401);
  const payload = form.get("draft");
  if (typeof payload !== "string" || payload.length > 180000)
    return fail("Invalid draft.");
  let input;
  try {
    input = JSON.parse(payload);
  } catch {
    return fail("Invalid draft.");
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return fail(
      "Check " + parsed.error.issues[0].path.join(" ") + " and try again.",
    );
  const data = new FormData();
  const action = form.get("action");
  const payloadData = {
    ...serialize(parsed.data),
    hasCover: form.has("cover"),
    removeCover: form.get("removeCover") === "true",
    publish:
      action === "publish" ? true : action === "unpublish" ? false : undefined,
    addPhoto: action === "gallery",
    deletePhoto: form.get("deletePhoto"),
  };
  const digest = createHash("sha256").update(JSON.stringify(payloadData));
  const file = form.get("cover");
  if (action === "gallery" && !file) return fail("Choose a photo.");
  if (file !== null) {
    if (!(file instanceof File) || file.size > 5242880)
      return fail("Choose an image up to 5 MB.", 413);
    try {
      const photo = sharp(await file.arrayBuffer(), {
        limitInputPixels: 26000000,
      });
      const { format } = await photo.metadata();
      if (!["jpeg", "png", "webp"].includes(format))
        return fail("Use a JPEG, PNG or WebP photo.");
      const bytes = await photo
        .rotate()
        .resize(
          action === "gallery" ? 1080 : 2000,
          action === "gallery" ? 1080 : 2000,
          { fit: "inside", withoutEnlargement: true },
        )
        .webp()
        .toBuffer();
      digest.update(bytes);
      data.set(
        "cover",
        new Blob([new Uint8Array(bytes)], { type: "image/webp" }),
        "cover.webp",
      );
    } catch {
      return fail(
        "Choose a valid JPEG, PNG or WebP photo up to 26 megapixels.",
      );
    }
  }
  const requestId = form.get("requestId");
  data.set(
    "payload",
    JSON.stringify({
      ...payloadData,
      key:
        typeof requestId === "string" && requestId
          ? digest.update(requestId).digest("hex")
          : "",
    }),
  );
  try {
    const res = await fetch(
      process.env.POCKETBASE_URL + "/api/wedconnect/drafts",
      {
        method: "POST",
        headers: { Authorization: auth.token },
        body: data,
        signal: AbortSignal.timeout(15000),
      },
    );
    if (res.status === 403) return fail("Verify your email before publishing. You can request a new link from your dashboard.", 403);
    if (res.status === 413) return fail("Choose an image up to 5 MB.", 413);
    if (res.status === 422)
      return fail("That wedding link is taken. Choose a different slug.", 422);
    if (res.status === 409)
      return fail(
        "Another tab saved changes. Copy your edits before reloading.",
        409,
      );
    if (res.status === 404) return fail("This draft is unavailable.", 404);
    if (res.status === 400)
      return fail("Check your wedding details and schedule.");
    if (res.ok) return Response.json(await res.json());
  } catch {
    /* Keep edits available for retry. */
  }
  return fail(
    "Save could not be confirmed. Check your connection and retry.",
    503,
  );
}
