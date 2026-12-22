import type { GalleryPhoto } from "./gallery";

export const labels = {
  hero: "Hero",
  story: "Our story",
  gallery: "Gallery",
  events: "Events & schedule",
  venue: "Venue & map",
  travel: "Travel & stay",
  faq: "FAQ",
  rsvp: "RSVP",
};
export type Kind = keyof typeof labels;
export const kinds = Object.keys(labels) as Kind[];
export type EventItem = {
  clientKey?: string;
  id: string;
  title: string;
  event_date: string;
  start_time: string;
  venue: string;
};
export const themes = {
  lantern_castle: "Lantern Castle",
  lantern_lake: "Lantern Night",
  marigold_glow: "Marigold Glow",
  divine: "Divine Temple",
  temple: "Temple Lights",
  church: "Chapel at Dusk",
  rose: "Wild rose",
  sage: "Olive grove",
  blue: "Coastal blue",
  moon: "Moonlit Palace",
  lotus: "Lotus Lake",
  marigold: "Marigold Court",
  storybook: "Once Upon Us",
  rosewater: "Rosewater",
};
export function artwork(theme: keyof typeof themes) {
  switch (theme) {
    case "storybook":
      return "/themes/storybook.svg";
    case "rosewater":
    case "lantern_castle":
    case "lantern_lake":
    case "marigold_glow":
    case "divine":
    case "temple":
    case "church":
    case "moon":
    case "lotus":
    case "marigold":
      return "/themes/" + theme + ".webp";
    default:
      return null;
  }
}
export type Draft = {
  id: string;
  revision: number;
  partner_one: string;
  partner_two: string;
  city: string;
  event_date: string;
  expires_at: string;
  slug: string;
  theme: keyof typeof themes;
  sections: { type: Kind; enabled: boolean }[];
  captions?: string[];
  rosewater?: {
    verse?: string;
    citation?: string;
    familyOne?: string;
    familyTwo?: string;
  };
  serviceOrder?: string;
  photoLayout?: GalleryPhoto[];
  story: string;
  events: EventItem[];
  venue: string;
  address: string;
  map: string;
  travel: string;
  faq: { question: string; answer: string }[];
  rsvp: string;
};
export function blank(): Draft {
  return {
    id: "",
    revision: 0,
    partner_one: "",
    partner_two: "",
    city: "",
    event_date: "",
    expires_at: "",
    slug: "",
    theme: "rose",
    sections: kinds.map((type) => ({ type, enabled: true })),
    story: "",
    events: [],
    venue: "",
    address: "",
    map: "",
    travel: "",
    faq: [],
    rsvp: "We would love to celebrate with you.",
  };
}
export function isExpired(day: string) {
  // Same cutoff as the PocketBase expiry helper, independent of browser zone.
  return !!day && Date.parse(day + "T18:30:00Z") <= Date.now();
}
export function safeLink(value: string) {
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function mapLinkError(value: string) {
  return value && !safeLink(value)
    ? "Enter a valid map link starting with https:// or http://."
    : "";
}

export function chapelLines(tamil = false) {
  return tamil
    ? [
        "ஒவ்வொரு காதலுக்கும் ஒரு கதை உண்டு…",
        "எங்கள் குடும்பங்களுடன் இணைந்து…",
        "எங்கள் மகிழ்ச்சியில் பங்கேற்க அழைக்கிறோம்.",
        "அன்பு ஒருபோதும் ஒழியாது.\n1 கொரிந்தியர் 13:8",
        "இரு இதயங்கள். ஒரு வாக்குறுதி.",
      ]
    : [
        "Every love story is written somewhere…",
        "Together with our families…",
        "We invite you to share our joy.",
        "Love never fails.\n1 Corinthians 13:8",
        "Two hearts. One promise.",
      ];
}

export function templeLines(tamil = false) {
  return tamil
    ? [
        "ஒரு புதிய தொடக்கம்…",
        "எங்கள் குடும்பங்களின் ஆசிகளுடன்…",
        "எங்கள் திருமணத்திற்கு அன்புடன் அழைக்கிறோம்.",
        "மணியோசையில் மலரும் ஓர் உறவு.",
        "அக்னி சாட்சியாக இரு மனங்கள் இணைகின்றன.",
      ]
    : [
        "An auspicious beginning…",
        "With the blessings of our families…",
        "Come, celebrate our wedding with us.",
        "As the temple bells ring, our lives come together.",
        "Before the sacred flame, we make our vows.",
      ];
}
