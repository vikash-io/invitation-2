import { artwork, type Draft } from "@/lib/invitation";
import { date, indiaDayStart } from "@/lib/attendance";
import { ArrowUpRight, Camera, Plus, PenLine } from "lucide-react";
import Landscape from "../builder/landscape";
import "../builder/invitation.css";
import Guests from "../guests";
import Link from "next/link";
import { pb, session } from "@/lib/auth";
import { redirect } from "next/navigation";

type Wedding = {
  id: string;
  status: string;
  slug: string;
  theme: Draft["theme"];
  title: string;
  event_date: string;
  revision: number;
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const auth = await session();
  if (!auth) redirect("/login");
  if (auth.record.role !== "couple") redirect("/admin");
  const requested = Number((await searchParams).page);
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
  const query = new URLSearchParams({
    filter: 'owner="' + auth.record.id + '"',
    sort: "-event_date,id",
    fields: "id,title,slug,theme,status,event_date,revision",
    page: String(page),
    perPage: "20",
  });
  const upcoming = new URLSearchParams({
    filter: query.get("filter") + ' && event_date >= "' + indiaDayStart() + '" && status != "archived"',
    sort: "event_date,id", fields: "event_date", perPage: "1",
  });
  const [res, nextRes] = await Promise.all([query, upcoming].map(params =>
    pb("weddings/records?" + params, undefined, auth.token)
  ));
  if (!res.ok || !nextRes.ok) throw new Error("Could not load weddings");
  const { items, totalItems, totalPages } = await res.json();
  const first = auth.record.name.trim().split(/\s+/)[0] || "there";
  const [next] = (await nextRes.json()).items;
  return (
    <main className="flex-1 couple-home">
      {!auth.record.verified && <p>Verify your email before publishing. <Link href="/verify">Request a verification email</Link></p>}
      <section className="dash-hero">
        <img src="/themes/rosewater-chapel.webp" alt="" />
        <div>
          <p className="eyebrow">Couple dashboard</p>
          <h1>
            Welcome back, <em>{first}.</em>
          </h1>
          <p>
            {totalItems
              ? totalItems +
                (totalItems === 1 ? " invitation" : " invitations") +
                (next ? " · next celebration " + date(next.event_date) : "")
              : "Create your first invitation to get started."}
          </p>
        </div>
        <div className="dash-actions">
          <Link className="dash-pill light" href="/dashboard/new">
            <Plus size={18} /> Create wedding
          </Link>
          <Link className="dash-pill ghost" href="/dashboard/booth">
            <Camera size={17} /> Open WEDCAMEO
          </Link>
        </div>
      </section>
      <h2 className="dash-heading">Your weddings</h2>
      {items.length > 0 && (
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <defs>
            <symbol id="palace" viewBox="0 0 600 240">
              <Landscape theme="rose" />
            </symbol>
            <symbol id="harbour" viewBox="0 0 600 240">
              <Landscape theme="blue" />
            </symbol>
          </defs>
        </svg>
      )}
      <div className="mb-8 grid grid-cols-1 gap-3">
        {!items.length && (
          <div className="empty-wedding rose">
            <Landscape theme="rose" />
            <h2>Your first invitation</h2>
            <p>
              Start with your names, a date and a place. Your invitation stays
              private until you publish it.
            </p>
          </div>
        )}
        {items.map((w: Wedding) => (
          <article
            key={w.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-100 bg-white p-6"
          >
            <div className={"keepsake " + (w.theme || "rose")}>
              {artwork(w.theme) ? (
                <Landscape theme={w.theme} />
              ) : (
                <svg
                  aria-hidden="true"
                  className="landscape"
                  viewBox="0 0 600 240"
                >
                  <use href={w.theme === "blue" ? "#harbour" : "#palace"} />
                </svg>
              )}
            </div>
            <div className="min-w-0 wrap-anywhere flex-1">
              <p className="status-pill" data-status={w.status}>
                {w.status}
              </p>
              <h2 className="my-1 text-xl font-semibold">{w.title}</h2>
              {date(w.event_date)}
            </div>
            {w.status !== "archived" && w.revision > 0 && (
              <Link
                className="font-bold text-[#993350] underline"
                href={"/dashboard/builder/" + w.id}
              >
                <PenLine size={15} /> Edit invitation
              </Link>
            )}
            {w.status === "published" && (
              <a className="font-semibold underline" href={"/w/" + w.slug}>
                Public invitation <ArrowUpRight size={16} />
              </a>
            )}
            <Guests id={w.id} />
          </article>
        ))}
        {page > 1 && (
          <Link href={"?page=" + (page - 1)}>Previous weddings</Link>
        )}
        {page < totalPages && (
          <Link href={"?page=" + (page + 1)}>More weddings</Link>
        )}
      </div>
    </main>
  );
}
