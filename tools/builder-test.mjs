import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { api, env, login } from "./api.mjs";
assert(
  /^wedtests[0-9]*$/.test(env.TEST_PROJECT),
  "Use the isolated Compose test project",
);
const origin = env.NEXT_PUBLIC_APP_URL;
const suffix = randomBytes(6).toString("hex");
const web = (path, cookie = "", options = {}) =>
  fetch("http://web:3000" + path, {
    ...options,
    headers: { origin, cookie, ...options.headers },
  });
async function account(name) {
  const email = name + suffix + "@example.test";
  const password = randomBytes(20).toString("hex");
  const record = await api("users/records", "", {
    name,
    email,
    password,
    passwordConfirm: password,
    phone: "12025550101",
    active: true,
    role: "couple",
  });
  const res = await web("/api/auth/login", "", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200);
  return {
    id: record.id,
    cookie: res.headers.get("set-cookie").split(";")[0],
    token: (await login(email, password)).token,
  };
}
const [a, b] = await Promise.all([account("alpha"), account("beta")]);
const event = {
  title: "Reception",
  venue: "Garden",
  event_date: "2028-02-29",
  start_time: "18:30",
  id: "",
};
const draft = {
  id: "",
  revision: 0,
  partner_one: "Anya",
  partner_two: "Joel",
  city: "Kochi",
  event_date: "2028-02-29",
  expires_at: "2028-03-01",
  slug: "anya-" + suffix,
  theme: "rose",
  sections: ["hero", "travel", "story", "events", "venue", "faq", "rsvp"].map(
    (type) => ({ type, enabled: type !== "travel" }),
  ),
  story: "Our story",
  travel: "Hotel",
  events: [event, { ...event, title: "Dinner" }],
  venue: "Hall",
  address: "Street",
  map: "https://example.org/",
  faq: [{ question: "When?", answer: "Soon" }],
  rsvp: "Join us",
};
const save = (data, user = a, photo, headers = {}) => {
  const body = new FormData();
  body.set("draft", JSON.stringify(data));
  if (photo) body.set("cover", new Blob([photo]), "cover.png");
  return web("/api/drafts", user.cookie, { method: "POST", body, headers });
};
async function expect(res, status = 200) {
  assert.equal(
    res.status,
    status,
    "Expected " +
      status +
      " received " +
      res.status +
      (res.status === status ? "" : " " + (await res.text()).slice(0, 150)),
  );
}
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
// A tab opened by A must not create its unsaved invitation under B after sign-in.
const switched = new FormData();
switched.set("draft", JSON.stringify(draft));
switched.set("editingAccount", a.id);
await expect(await web("/api/drafts", b.cookie, { method: "POST", body: switched }), 401);
const created = await save(draft, a, png);
await expect(created);
const { id, ids, revision } = await created.json();
const updated = {
  ...draft,
  id,
  revision,
  events: draft.events.map((v, i) => ({ ...v, id: ids[i] })),
};
const read = () => api("weddings/records/" + id, a.token);
assert.equal((await read()).expires_at, "2028-03-01 18:30:00.000Z");
const cover = "/api/drafts/" + id + "/cover";
const page = "/dashboard/builder/" + id;
await expect(await web(cover, a.cookie));
await expect(await web(cover, b.cookie), 404);
await expect(await web(cover), 404);
await expect(await web("/api/weddings/" + draft.slug), 404);
await expect(await save(updated, b), 404);
await expect(await save(updated, { cookie: "" }), 401);
await expect(await save(draft, b), 422);
await expect(
  await save(updated, a, null, { origin: "https://example.test" }),
  403,
);
console.log(
  "PASS private drafts, cover access, duplicate slugs and origin checks",
);
for (const invalid of [
  { photoLayout: [{ file: "a.webp", frame: "square", x: 101, y: 0 }] },
  { photoLayout: [{ file: "a.webp", frame: "invalid", x: 0, y: 0 }] },
  { map: "javascript:alert(1)" },
  { event_date: "2028-02-30" },
  { sections: [] },
  { published: true },
  { owner: "other" },
  { events: [{ ...event, start_time: "24:10" }] },
]) {
  await expect(await save({ ...updated, ...invalid }), 400);
}
await expect(await save(updated, a, "bad file"), 400);
await expect(
  await save({
    ...updated,
    city: "Wrong",
    events: [
      { ...event, id: ids[0], title: "Wrong" },
      { ...event, id: ids[0] },
    ],
  }),
  400,
);
assert.equal((await read()).city, "Kochi");
assert.equal(
  (await api("wedding_events/records/" + ids[0], a.token)).title,
  "Reception",
);
console.log("PASS malformed drafts and transactional rollback");
const edit = {
  ...updated,
  expires_at: "",
  events: [{ ...updated.events[1], title: "Party" }],
};
const attempts = await Promise.all(Array.from({ length: 6 }, () => save(edit)));
assert.deepEqual(
  attempts.map((r) => r.status).sort(),
  [200, 409, 409, 409, 409, 409],
);
const saved = await read();
assert.equal(saved.expires_at, "");
assert.equal(saved.revision, 2);
assert.equal(saved.sections[1].enabled, false);
assert.equal(
  (await api("wedding_events/records/" + ids[1], a.token)).title,
  "Party",
);
await api("wedding_events/records/" + ids[0], a.token, undefined, "GET", [404]);
console.log(
  "PASS stable event IDs, deletion, never expire and six concurrent saves",
);
const responses = await Promise.all(
  Array.from({ length: 12 }, (_, i) =>
    save({ ...draft, slug: "parallel-" + i + "-" + suffix }, i % 2 ? a : b),
  ),
);
for (const res of responses) await expect(res);
console.log("PASS 12 parallel draft creates across two couples");
const owner = await web(page, a.cookie);
await expect(owner);
assert((await owner.text()).includes("Anya"));
const denied = await web(page, b.cookie);
assert(!(await denied.text()).includes(draft.slug));
console.log("PASS editor ownership");
const race = await Promise.all(
  [a, b].map((user) => save({ ...draft, slug: "same-" + suffix }, user)),
);
assert.deepEqual(race.map((r) => r.status).sort(), [200, 422]);
const foreign = (await responses[1].json()).ids[0];
await expect(
  await save({ ...edit, revision: 2, events: [{ ...event, id: foreign }] }),
  400,
);
assert.equal((await read()).revision, 2);
const extension = await save({
  ...edit,
  revision: 2,
  expires_at: "2032-06-01",
});
await expect(extension);
assert.equal((await read()).expires_at, "2032-06-01 18:30:00.000Z");
console.log(
  "PASS concurrent slug claim, foreign event rejection and extending expiry",
);
async function action(revision, action, requestId, extra = {}) {
  const body = new FormData();
  body.set("draft", JSON.stringify({ ...edit, revision, ...extra }));
  body.set("requestId", requestId);
  body.set("action", action);
  if (action === "gallery") body.set("cover", new Blob([png]), "photo.png");
  const res = await web("/api/drafts", a.cookie, { method: "POST", body });
  await expect(res);
  return res.json();
}
const blocked = new FormData();
blocked.set("draft", JSON.stringify({ ...edit, revision: 3 }));
blocked.set("action", "publish");
assert.equal((await web("/api/drafts", a.cookie, { method: "POST", body: blocked })).status, 403);
const verify = (cookie, data) => web("/api/verification", cookie, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
});
assert.equal((await verify(a.cookie, { action: "resend" })).status, 204);
const { readFile } = await import("node:fs/promises");
let verification;
for (let i = 0; i < 40 && !verification; i++) {
  verification = await readFile("/mail/verify-" + a.id, "utf8").catch(() => "");
  if (!verification) await new Promise(resolve => setTimeout(resolve, 100));
}
const token = verification.match(/\/verify#token=([^"]+)/)?.[1];
assert.ok(token, "Expected a verification link in the test inbox");
assert.equal((await verify("", { action: "confirm", token })).status, 204);
assert.equal((await action(3, "publish", "first")).published, true);
assert.equal((await action(3, "publish", "first")).revision, 4);
const changes = {
  city: "Chennai",
  expires_at: "2032-04-01",
  theme: "church",
  captions: ["Opening", "", "", "Aisle message"],
};
assert.equal((await action(4, "", "second", changes)).published, true);
assert.equal((await read()).city, "Chennai");
assert.deepEqual(
  (await read()).sections.find((s) => s.type === "hero").captions,
  changes.captions,
);
assert.equal((await read()).expires_at, "2032-04-01 18:30:00.000Z");
const gallery = await action(5, "gallery", "third", changes);
assert.equal(gallery.gallery.length, 1);
const publicPhoto = "/w/" + draft.slug + "/cover?gallery=0";
await expect(await web(publicPhoto));
await expect(await web(cover + "?gallery=0", b.cookie), 404);
const pair = await action(6, "gallery", "second-photo", changes);
assert.equal(pair.gallery.length, 2);
const photoLayout = [
  { file: pair.gallery[1], frame: "landscape", x: 15, y: 75 },
  { file: pair.gallery[0], frame: "original", x: 50, y: 50 },
];
await action(7, "", "arrange", { ...changes, photoLayout });
assert.deepEqual(
  (await read()).sections.find((s) => s.type === "gallery").photoLayout,
  photoLayout,
);
async function verifyGallery(theme) {
  const site = await web("/w/" + draft.slug);
  await expect(site);
  const html = await site.text();
  assert(!pair.gallery.some((file) => html.includes(file)));
  assert(html.includes(`class="invitation ${theme}`));
  assert.equal(html.includes('class="story-viewer"'), theme === "storybook");
  if (theme === "rosewater") {
    assert.match(html, /class="rw-picture"/);
    assert.match(html, /Anya/);
    assert.match(html, /Joel/);
    assert.match(html, /Family from builder/);
    assert.match(html, /Blessing from builder/);
    assert.doesNotMatch(html, /Noel|Mira|Personalise|Aisle message/);
  }
  assert.equal((html.match(/class="cn-photo-track"/g) ?? []).length, 1);
  assert.equal((html.match(/class="cn-photo-slide"/g) ?? []).length, 2);
  assert.match(html, /class="cn-photo-nav"/);
  const images = html.match(/<img [^>]*data-frame="[^"]+"[^>]*>/g);
  assert.equal(images?.length, 2);
  assert.match(images[0], /gallery=1/);
  assert.match(images[0], /object-position:15% 75%/);
  assert.match(images[1], /gallery=0/);
}
await verifyGallery("church");
await action(8, "", "story-gallery", { ...changes, theme: "storybook", photoLayout });
await verifyGallery("storybook");
await action(9, "", "rosewater-gallery", {
  ...changes,
  theme: "rosewater",
  rosewater: { familyTwo: "Family from builder" },
  serviceOrder: "Blessing from builder",
  photoLayout,
});
await verifyGallery("rosewater");
console.log("PASS Rosewater cover, personalisation and ordered gallery");
console.log("PASS saved gallery order, crop position and private file names");
assert.equal(
  (await action(10, "unpublish", "fourth", changes)).published,
  false,
);
await expect(await web(publicPhoto), 404);
console.log("PASS publishing, repeated saves, live edits and gallery access");
const guestsPath = "/api/guests/" + id;
await expect(await web(guestsPath), 403);
await expect(await web(guestsPath, b.cookie), 404);
await expect(await web(guestsPath + "?live", b.cookie), 404);
const lists = await web(guestsPath, a.cookie);
await expect(lists);
assert.equal((await lists.json()).events[0].title, "Party");
console.log("PASS guest list and live stream ownership");
