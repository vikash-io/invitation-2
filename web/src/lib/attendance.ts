export type Guest = {
  id: string;
  wedding: string;
  guest_name: string;
  guest_phone: string;
  guest_count: number;
  attendance: string;
  food_preference: string;
  message: string;
  created: string;
  event_answers: { event_id: string; attending: boolean }[] | null;
};
export type Ceremony = { id: string; title: string; wedding: string };
export function attending(g: Guest, id: string) {
  return (
    Array.isArray(g.event_answers) &&
    g.event_answers.some((a) => a?.event_id === id && a.attending === true)
  );
}
export function totals(guests: Guest[], events: Ceremony[]) {
  const count = (matches: (g: Guest) => boolean) =>
    guests.reduce(
      (sum, g) =>
        sum + (g.attendance === "yes" && matches(g) ? g.guest_count : 0),
      0,
    );
  return {
    replies: guests.length,
    people: count(() => true),
    declines: guests.filter((g) => g.attendance === "no").length,
    veg: count((g) => g.food_preference === "veg"),
    nonVeg: count((g) => g.food_preference === "non-veg"),
    events: events.map((e) => ({
      ...e,
      count: count((g) => attending(g, e.id)),
    })),
  };
}
export function date(value: string) {
  return value
    ? new Date(value).toLocaleDateString("en-GB", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
      })
    : "—";
}

export function indiaDayStart(now = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
  return new Date(day + "T00:00:00+05:30").toISOString().replace("T", " ");
}
