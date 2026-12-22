// Expired records are invisible through the collection API. Disclose only
// whether a previously public invitation has ended, never its contents.
routerAdd("GET", "/api/wedconnect/ended/{slug}", (e) => {
  const slug = e.request.pathValue("slug");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80)
    return e.noContent(404);
  const rows = e.app.findRecordsByFilter(
    "weddings",
    'slug = {:slug} && published = true && status = "published" && expires_at != "" && expires_at <= @now',
    "",
    1,
    0,
    { slug },
  );
  return e.noContent(rows.length ? 410 : 404);
});

onRecordCreateRequest((e) => {
  if (e.auth) return e.next();
  const r = e.record;
  const wedding = e.app.findRecordById("weddings", r.getString("wedding"));
  const sections = JSON.parse(wedding.getString("sections") || "null");
  r.set("guest_phone", r.getString("guest_phone").replace(/^\+/, ""));
  const enabled = (type) =>
    !sections || sections.some((s) => s.type === type && s.enabled);
  if (!enabled("rsvp")) throw new BadRequestError("Replies are closed.");
  if (!r.getString("food_preference") || !r.getString("guest_name").trim())
    throw new BadRequestError("Missing guest details.");
  const events = enabled("events")
    ? e.app.findRecordsByFilter("wedding_events", "wedding = {:id}", "", 0, 0, {
        id: wedding.id,
      })
    : [];
  const ids = new Set(events.map((row) => row.id));
  const answers = JSON.parse(r.getString("event_answers") || "null");
  if (
    !Array.isArray(answers) ||
    answers.length !== ids.size ||
    answers.some(
      (a) =>
        !a ||
        typeof a.attending !== "boolean" ||
        Object.keys(a).length !== 2 ||
        !ids.delete(a.event_id),
    )
  )
    throw new BadRequestError("Answer once for every event.");
  const attendance = r.getString("attendance");
  if (
    !["yes", "no"].includes(attendance) ||
    (attendance === "no") !== (r.getString("food_preference") === "none") ||
    (events.length &&
      answers.some((a) => a.attending) !== (attendance === "yes"))
  )
    throw new BadRequestError("Check attendance.");
  e.next();
}, "rsvps");
