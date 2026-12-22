import type { NextApiRequest, NextApiResponse } from "next";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export default async function photo(req: NextApiRequest, res: NextApiResponse) {
  const { name } = req.query;
  if (
    process.env.NODE_ENV !== "development" ||
    (name !== "couple" && name !== "family" && name !== "reception")
  ) {
    return res.status(404).end();
  }
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  try {
    const image = await readFile(
      join(process.cwd(), "src/.local-invitations/ivory", name + ".webp"),
    );
    res.setHeader("Content-Type", "image/webp");
    return res.send(image);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return res.status(404).end();
    throw error;
  }
}
