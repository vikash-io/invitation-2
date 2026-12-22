import { artwork } from "@/lib/invitation";
import sharp from "sharp";
import { invitation, type InviteParams } from "@/lib/public-invitation";

export async function GET(req: Request, { params }: InviteParams) {
  try {
    const { slug } = await params;
    const result = await invitation(slug);
    if (!result || result === "ended")
      return new Response(null, { status: 404 });
    const { data, cover } = result;
    const index = new URL(req.url).searchParams.get("gallery");
    if (index !== null) {
      const name = result.gallery[Number(index)];
      if (
        !name ||
        !data.sections.some((s) => s.type === "gallery" && s.enabled)
      )
        return new Response(null, { status: 404 });
      const file = await fetch(
        process.env.POCKETBASE_URL +
          "/api/files/weddings/" +
          data.id +
          "/" +
          encodeURIComponent(name),
        { cache: "no-store", signal: AbortSignal.timeout(8000) },
      );
      return new Response(file.body, {
        status: file.status,
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    let image;
    if (cover && data.sections.some((s) => s.type === "hero" && s.enabled)) {
      const res = await fetch(
        process.env.POCKETBASE_URL +
          "/api/files/weddings/" +
          data.id +
          "/" +
          encodeURIComponent(cover),
        {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        },
      );
      if (res.status >= 500) return new Response(null, { status: 503 });
      if (res.ok) {
        image = sharp(await res.arrayBuffer()).resize({
          width: 1600,
          withoutEnlargement: true,
        });
      }
    }
    const art = artwork(data.theme);
    if (!image && art) {
      image = sharp(process.cwd() + "/public" + art).resize(1200, 630, {
        position: "south",
      });
    }
    if (!image) {
      // Share the same themed card for absent, hidden or missing files.
      const color = {
        rose: "#923854",
        sage: "#416557",
        blue: "#385b7c",
        moon: "#12204a",
        divine:"#752712",
        temple: "#083d3e",
        church: "#232943",
        lotus: "#255642",
        marigold_glow: "#361b21",
        lantern_lake: "#101a33",
        lantern_castle: "#1c1222",
        marigold: "#8c303b",
        storybook: "#53223e",
        rosewater: "#84354d",
      }[data.theme];
      image = sharp(
        Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
        <rect width="1200" height="630" fill="${color}"/>
        <g stroke="#ffedca" fill="none"><rect x="36" y="36" width="1128" height="558" stroke-width="2"/>
        <circle cx="530" cy="315" r="123" stroke-width="12"/>
        <circle cx="670" cy="315" r="123" stroke-width="12"/></g></svg>`),
      );
    }
    return new Response(
      new Uint8Array(await image.jpeg({ quality: 88 }).toBuffer()),
      {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
