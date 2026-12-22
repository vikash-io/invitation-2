"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { date, type totals } from "@/lib/attendance";
import { themes } from "@/lib/invitation";
import { ArrowUpRight, Search, X } from "lucide-react";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  created: string;
  active: boolean;
};
export type Wedding = {
  id: string;
  owner: string;
  title: string;
  slug: string;
  event_date: string;
  theme: keyof typeof themes;
  status: string;
  created: string;
};
type Invitation = Wedding & {
  ownerName: string;
  summary: ReturnType<typeof totals>;
};

export default function Console({
  users,
  weddings,
  self,
}: {
  users: (User & { count: number })[];
  weddings: Invitation[];
  self: string;
}) {
  const [tab, setTab] = useState("Accounts"),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(0);
  const [selected, select] = useState<Invitation>();
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const accounts = tab === "Accounts";
  const matches = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  const people = users.filter((u) =>
    matches([u.name, u.email, u.phone].join(" ")),
  );
  const sites = weddings.filter((w) =>
    matches([w.title, w.slug, w.ownerName].join(" ")),
  );
  const count = accounts ? people.length : sites.length;
  const start = page * 15;
  async function toggle(u: User) {
    if (
      !confirm(
        (u.active ? "Disable" : "Enable") + " access for " + u.email + "?",
      )
    )
      return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: u.id, active: !u.active }),
      });
      if (!res.ok) throw Error();
      setNotice(u.name + (u.active ? " disabled." : " enabled."));
      router.refresh();
    } catch {
      setNotice("Could not update access. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="directory">
      <div className="toolbar">
        <div>
          {["Accounts", "Weddings"].map((label) => (
            <button
              key={label}
              aria-pressed={tab === label}
              onClick={() => {
                setTab(label);
                setQuery("");
                setPage(0);
                setNotice("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label={"Search " + tab}
            placeholder={
              accounts ? "Name, email or phone" : "Couple, owner or slug"
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
      </div>
      {notice && <p role="status">{notice}</p>}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {(accounts
                ? [
                    "Account",
                    "Phone",
                    "Signed up",
                    "Weddings",
                    "Status",
                    "Access",
                  ]
                : [
                    "Couple",
                    "Owner",
                    "Wedding date",
                    "Theme",
                    "Status",
                    "RSVPs",
                    "Created",
                    "Site",
                  ]
              ).map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {accounts
              ? people.slice(start, start + 15).map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      {u.role === "super_user" && " · Staff"}
                      <small>{u.email}</small>
                    </td>
                    <td>{u.phone}</td>
                    <td>{date(u.created)}</td>
                    <td>{u.count}</td>
                    <td>
                      <span className={u.active ? "on" : "off"}>
                        {u.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td>
                      {u.id === self ? (
                        "You"
                      ) : (
                        <button disabled={busy} onClick={() => toggle(u)}>
                          {u.active ? "Disable" : "Enable"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              : sites.slice(start, start + 15).map((w) => (
                  <tr key={w.id}>
                    <td>
                      <button
                        onClick={() => {
                          select(w);
                          modal.current?.showModal();
                        }}
                      >
                        {w.title}
                      </button>
                      <small>/w/{w.slug}</small>
                    </td>
                    <td>{w.ownerName}</td>
                    <td>{date(w.event_date)}</td>
                    <td>{themes[w.theme] || "Default"}</td>
                    <td>
                      <span className={w.status === "published" ? "on" : "off"}>
                        {w.status}
                      </span>
                    </td>
                    <td>{w.summary.replies}</td>
                    <td>{date(w.created)}</td>
                    <td>
                      {w.status === "published" ? (
                        <a href={"/w/" + w.slug} aria-label={"Open " + w.title}>
                          <ArrowUpRight size={18} />
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      <div className="pager">
        {count
          ? start + 1 + "–" + Math.min(count, start + 15) + " of " + count
          : "No matches"}
        <button disabled={!page} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <button
          disabled={start + 15 >= count}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
      <dialog ref={modal} aria-label="RSVP summary">
        <button
          aria-label="Close"
          className="float-right"
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
        {selected && (
          <>
            <p className="eyebrow">RSVP summary</p>
            <h2>{selected.title}</h2>
            <p>
              {date(selected.event_date)} · {selected.ownerName}
            </p>
            <div className="metrics">
              {Object.entries({
                Replies: selected.summary.replies,
                Attending: selected.summary.people,
                "Declined parties": selected.summary.declines,
                Veg: selected.summary.veg,
                "Non-veg": selected.summary.nonVeg,
              }).map(([key, value]) => (
                <div key={key}>
                  {key}
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            {selected.summary.events.map((e) => (
              <p key={e.id} className="border-t border-rose-100 py-3">
                {e.title}
                <strong className="float-right">{e.count}</strong>
              </p>
            ))}
          </>
        )}
      </dialog>
    </section>
  );
}
