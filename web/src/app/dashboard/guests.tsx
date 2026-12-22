"use client";
import { Choice } from "@/components/form-controls";
import { useEffect, useState } from "react";
import {
  attending,
  date,
  totals,
  type Ceremony,
  type Guest,
} from "@/lib/attendance";
import "./reports.css";

function exportRows(rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const s = String(value);
          const safe = /^\s*[=+@-]|^[\t\r\n]/.test(s) ? "'" + s : s;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "wedding-guests.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default function Guests({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ guests: Guest[]; events: Ceremony[] }>();
  const [status, setStatus] = useState("Loading…");
  const [query, setQuery] = useState(""),
    [event, setEvent] = useState("");
  useEffect(() => {
    if (!open) return;
    const path = "/api/guests/" + id;
    const live = new EventSource(path + "?live");
    let connected = false,
      closed = false,
      sequence = 0;
    async function refresh() {
      const turn = ++sequence;
      try {
        const res = await fetch(path, { cache: "no-store" });
        if (!res.ok) throw Error();
        const next = await res.json();
        if (!closed && turn === sequence) {
          setData(next);
          setStatus(connected ? "Live" : "Connecting…");
        }
      } catch {
        if (!closed && turn === sequence) {
          setData(undefined);
          setStatus("Unable to load replies. Check your login or connection.");
        }
      }
    }
    live.onmessage = () => {
      connected = true;
      void refresh();
    };
    live.onerror = () => {
      connected = false;
      setStatus("Reconnecting…");
    };
    void refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      closed = true;
      live.close();
      clearInterval(timer);
    };
  }, [open, id]);
  const { guests, events } = data ?? { guests: [], events: [] };
  const counts = totals(guests, events);
  const rows = guests
    .filter(
      (g) =>
        (!event || attending(g, event)) &&
        [g.guest_name, g.guest_phone, g.message]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .map((g) => [
      g.guest_name,
      g.guest_phone,
      g.attendance,
      g.guest_count,
      events
        .filter((e) => attending(g, e.id))
        .map((e) => e.title)
        .join(", ") || "—",
      g.food_preference || "—",
      g.message,
      date(g.created),
    ]);
  const columns = [
    "Name",
    "Phone",
    "RSVP",
    "People",
    "Events attending",
    "Food",
    "Message",
    "Received",
  ];
  return (
    <div className="report">
      <button
        type="button"
        className="primary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close guest list" : "View RSVPs"}
      </button>
      {open && (
        <>
          <span className="ml-4 text-sm" role="status">
            {status}
          </span>
          {data && (
            <>
              <div className="metrics">
                {Object.entries({
                  RSVPs: counts.replies,
                  Attending: counts.people,
                  "Declined parties": counts.declines,
                  Veg: counts.veg,
                  "Non-veg": counts.nonVeg,
                }).map(([key, value]) => (
                  <div key={key}>
                    {key}
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              {counts.events.length > 0 && (
                <div className="event-totals">
                  {counts.events.map((e) => (
                    <span key={e.id}>
                      {e.title} · <b>{e.count}</b>
                    </span>
                  ))}
                </div>
              )}
              <div className="filters">
                <input
                  type="search"
                  aria-label="Search guests"
                  placeholder="Search guests or phone"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Choice label="Filter by event" hideLabel value={event} onChange={setEvent}
                  options={[["", "All events"], ...events.map((e): [string, string] => [e.id, e.title])]} />
                <button
                  className="primary"
                  disabled={!rows.length}
                  onClick={() => exportRows([columns, ...rows])}
                >
                  Export CSV
                </button>
              </div>
              {rows.length ? (
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {columns.map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, i) => (
                        <tr key={i}>
                          {row.map((v, j) => (
                            <td key={j}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>
                  {guests.length ? "No matching guests." : "No replies yet."}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
