import type { NextConfig } from "next";

const people = "/themes/lantern/people";
const hairTextures = {
  T_Hair_1_BaseColor: "b00d696a08d8",
  T_Hair_1_Normal: "b2609a21614f",
  T_Hair_2_BaseColor: "c44eee01582b",
  T_Hair_2_Normal: "fdeadb3e9219",
};
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  async redirects() {
    // Previously served models may still refer to the unversioned filenames.
    return Object.entries(hairTextures).flatMap(([name, hash]) =>
      [name, name + "_png", "hair/" + name].map(alias => ({
        source: people + "/" + alias + ".png",
        destination: people + "/" + name + "." + hash + ".png",
        permanent: false,
      }))
    );
  },
  async headers() {
    const textures = Object.entries(hairTextures).map(([name, hash]) => ({
      source: people + "/" + name + "." + hash + ".png",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }));
    return [...textures, { source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ] }];
  },
};
export default config;
