import type { EventItem } from "@/lib/invitation";

function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[;,]/g, "\\$&");
}

// Calendar content lines wrap at 75 octets, including the continuation space.
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "",
    length = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (length + size > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += char;
    length += size;
  }
  return result;
}

export function downloadCalendar(
  slug: string,
  couple: string,
  events: (EventItem & { instant?: Date })[],
) {
  const key = slug || "invitation";
  const url = slug
    ? location.origin + "/w/" + slug
    : location.origin + location.pathname;
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//celebratenow//Wedding//EN",
  ];
  for (const event of events) {
    const day = event.event_date.replaceAll("-", "");
    // Preserve floating wall times unless the invitation provides an exact instant.
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + key + "-" + event.id + "@" + location.hostname,
      "DTSTAMP:" + stamp,
      event.instant
        ? "DTSTART:" +
            event.instant.toISOString().replace(/[-:]/g, "").split(".")[0] +
            "Z"
        : event.start_time
          ? "DTSTART:" + day + "T" + event.start_time.replace(":", "") + "00"
          : "DTSTART;VALUE=DATE:" + day,
      "SUMMARY:" +
        escapeText([couple, event.title].filter(Boolean).join(" · ")),
      "LOCATION:" + escapeText(event.venue),
      "URL:" + url,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR", "");
  const link = document.createElement("a");
  link.download = key + ".ics";
  link.href = URL.createObjectURL(
    new Blob([lines.map(fold).join("\r\n")], {
      type: "text/calendar;charset=utf-8",
    }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
