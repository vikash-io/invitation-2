import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import { themes } from "@/lib/invitation";
import Landing from "./landing/landing";
import "./landing/landing.css";

const demos = [
  {
    theme: "Rosewater",
    photo: "/themes/rosewater-evening.webp",
    href: "/elaine-and-joel",
    city: "Tirunelveli",
  },
  {
    theme: "WEDCAMEO photo booth",
    photo: "/themes/wedcameo.webp",
    href: "/cameo-demo",
  },
  {
    theme: "Marigold Glow",
    photo: "/themes/marigold_glow.webp",
    href: "/marigold-preview",
    city: "Goa",
  },
  {
    theme: "Once Upon Us",
    photo: "/themes/storybook.svg",
    href: "/storybook-preview",
    city: "Udaipur",
  },
  {
    theme: "Chapel at Dusk",
    photo: "/themes/chapel-walk.webp",
    href: "/chapel-preview",
    city: "Kochi",
  },
  {
    theme: "Lantern Castle",
    photo: "/themes/lantern_castle.webp",
    href: "/castle-preview",
    city: "Jaipur",
  },
  {
    theme: "Divine Temple",
    photo: "/themes/divine-pair.webp",
    href: "/temple-preview",
    city: "Madurai",
  },
  {
    theme: "Lantern Night",
    photo: "/themes/lantern_lake.webp",
    href: "/lantern-preview",
    city: "Udaipur",
  },
];

export default function Home() {
  const keys = Object.keys(themes) as (keyof typeof themes)[];
  const collection = demos.flatMap(({ theme, city, photo, href }) => {
    if (!city) return [];
    const key = keys.find((id) => themes[id] === theme);
    if (!key) throw new Error("Unknown invitation demo: " + theme);
    return [{ key, city, photo, href }];
  });
  const booth = demos.find((demo) => demo.href === "/cameo-demo")!;
  return <Landing collection={collection} booth={booth} />;
}
