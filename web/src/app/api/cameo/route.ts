import { appOrigin } from "@/lib/app-origin";
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import { session, sameOrigin } from "@/lib/auth";

type Portrait = { owner: string; jpeg: Buffer; expires: number };
// Single-process booth. Keep photos out of PocketBase and disk caches.
const runtime = globalThis as typeof globalThis & { cameoPhotos?: Map<string, Portrait> };
const photos = runtime.cameoPhotos ??= new Map<string, Portrait>();
const lifetime = 15 * 60_000;
const maxBytes = 2_000_000;

// Bound stored bytes to 100 x 2 MB and reserve room for other couples.
function capacity(owner: string) {
  const now = Date.now();
  const own: number[] = [];
  let earliest = Infinity;
  for (const [key, photo] of photos) {
    if (photo.expires <= now) {
      remove(key);
      continue;
    }
    earliest = Math.min(earliest, photo.expires);
    if (photo.owner === owner) own.push(photo.expires);
  }
  if (own.length < 20 && photos.size < 100) return null;
  const mine = own.length >= 20;
  const next = mine ? Math.min(...own) : earliest;
  return new Response(null, { status: mine ? 429 : 503, headers: {
    "Retry-After": String(Math.max(1, Math.ceil((next - now) / 1000))),
  } });
}

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function remove(key: string) {
  photos.get(key)?.jpeg.fill(0);
  photos.delete(key);
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const { token } = await request.json().catch(() => null) ?? {};
  if (typeof token !== "string" || !/^[\w-]{43}$/.test(token)) {
    return new Response(null, { status: 400 });
  }
  const key = digest(token);
  const photo = photos.get(key);
  if (!photo || Date.now() >= photo.expires) {
    remove(key);
    return new Response(null, { status: 410 });
  }
  return new Response(new Uint8Array(photo.jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "X-Remaining-Ms": String(photo.expires - Date.now()),
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'attachment; filename="wedcameo.jpg"',
    },
  });
}

export async function PUT(request: Request) {
  if (request.headers.get("origin") !== appOrigin() ||
      request.headers.get("content-type") !== "image/jpeg") {
    return new Response(null, { status: 403 });
  }
  const auth = await session();
  if (auth?.record.role !== "couple") return new Response(null, { status: 403 });
  const owner = auth.record.id;
  const full = capacity(owner);
  if (full) return full;
  const size = Number(request.headers.get("content-length"));
  if (!size || size > maxBytes) return new Response(null, { status: 413 });
  const input = Buffer.from(await request.arrayBuffer());
  if (input.length > maxBytes || input[0] !== 0xff || input[1] !== 0xd8) {
    return new Response(null, { status: 400 });
  }
  const jpeg = await sharp(input, { limitInputPixels: 2_000_000 })
    .jpeg({ quality: 92 }).toBuffer().catch(() => null);
  if (!jpeg) return new Response(null, { status: 400 });
  if (jpeg.length > maxBytes) return new Response(null, { status: 413 });
  // Concurrent conversions can fill the remaining slots. Recheck before insertion.
  const filled = capacity(owner);
  if (filled) return filled;
  const token = randomBytes(32).toString("base64url");
  const key = digest(token);
  photos.set(key, { owner, jpeg, expires: Date.now() + lifetime });
  setTimeout(() => remove(key), lifetime).unref();
  return Response.json({ token }, { headers: { "Cache-Control": "no-store" } });
}
