import { session } from "@/lib/auth";
import { redirect } from "next/navigation";
import { records } from "@/lib/records";
import { totals, type Guest, type Ceremony } from "@/lib/attendance";
import Console, { type User, type Wedding } from "../console";
import "../../dashboard/reports.css";
import "../admin.css";

function group<T extends { wedding: string }>(items: T[]) {
  const map = new Map<string, T[]>();
  for (const row of items) {
    const rows = map.get(row.wedding) ?? [];
    rows.push(row);
    map.set(row.wedding, rows);
  }
  return map;
}
export default async function Page() {
  const auth = await session();
  if (!auth) redirect("/login");
  if (auth.record.role !== "super_user") redirect("/dashboard");
  const [users, weddings, guests, events] = await Promise.all([
    records<User>(
      auth,
      "users",
      "id,name,email,phone,created,role,active",
      "",
      "-created,id",
    ),
    records<Wedding>(
      auth,
      "weddings",
      "id,owner,title,slug,event_date,theme,status,created",
      "",
      "-created,id",
    ),
    records<Guest>(
      auth,
      "rsvps",
      "wedding,guest_count,attendance,food_preference,event_answers",
    ),
    records<Ceremony>(
      auth,
      "wedding_events",
      "id,title,wedding",
      "",
      "position,id",
    ),
  ]);
  const byWedding = group(guests),
    schedule = group(events);
  const counts = new Map<string, number>();
  const owners = new Map(users.map((u) => [u.id, u]));
  const invitations = weddings.map((w) => {
    counts.set(w.owner, (counts.get(w.owner) ?? 0) + 1);
    return {
      ...w,
      ownerName: owners.get(w.owner)?.name ?? "Unknown",
      summary: totals(byWedding.get(w.id) ?? [], schedule.get(w.id) ?? []),
    };
  });
  const week = Date.now() - 7 * 86400000;
  const recent = (row: { created: string }) => Date.parse(row.created) >= week;
  const published = weddings.filter((w) => w.status === "published").length;
  const drafts = weddings.filter((w) => w.status === "draft").length;
  return (
    <main className="admin report flex-1">
      <section className="dash-hero admin-hero">
        <img src="/themes/divine-wide.webp" alt="" />
        <div>
          <p className="eyebrow">Super user · {auth.record.name}</p>
          <h1>
            Platform <em>overview.</em>
          </h1>
        </div>
        <div className="overview">
        {[
          [
            "Accounts",
            users.length,
            users.filter(recent).length + " new in 7 days",
          ],
          [
            "Weddings",
            weddings.length,
            weddings.filter(recent).length + " new in 7 days",
          ],
          ["Published", published, drafts + " drafts"],
          [
            "RSVPs",
            guests.length,
            totals(guests, []).people + " people attending",
          ],
        ].map(([label, value, detail]) => (
          <div key={label}>
            {label}
            <strong>{value}</strong>
            <small>{detail}</small>
          </div>
        ))}
        </div>
      </section>
      <Console
        self={auth.record.id}
        users={users.map((u) => ({ ...u, count: counts.get(u.id) ?? 0 }))}
        weddings={invitations}
      />
    </main>
  );
}
