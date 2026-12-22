import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { api, env, login, root } from "./api.mjs";

assert(
  /^wedtests[0-9]*$/.test(env.TEST_PROJECT),
  "Use the isolated Compose test project",
);
const home = await (await fetch("http://web:3000/")).text();
for (const [demo, portrait, entrance] of [
  ["marigold-preview", "marigold_glow.webp", "Open invitation"],
  ["cameo-demo", "wedcameo.webp", "Start camera"],
  ["temple-preview", "divine-pair.webp", "Enter the temple"],
  ["chapel-preview", "chapel-walk.webp", "Walk the aisle"],
  ["castle-preview", "lantern_castle.webp", "lantern invitation"],
  ["lantern-preview", "lantern_lake.webp", "lantern invitation"],
  ["rosewater-preview", "rosewater-evening.webp", "Noel"],
  ["storybook-preview", "storybook.svg", "Begin our story"],
]) {
  const homepageRoute = demo === "rosewater-preview" ? "elaine-and-joel" : demo;
  assert(home.includes(`href="/${homepageRoute}"`));
  assert(home.includes(`src="/themes/${portrait}"`));
  const preview = await fetch("http://web:3000/" + demo, { redirect: "error" });
  assert.equal(preview.status, 200);
  const html = await preview.text();
  assert(html.includes(entrance));
  if (demo === "rosewater-preview") {
    for (const scene of [
      "opening", "couple", "families", "holy", "order", "reception",
      "invite-env", "closing", "site-foot",
    ]) assert(html.includes(`class="${scene}"`), scene);
    for (const type of [
      "hero", "story", "gallery", "events", "venue", "travel", "faq", "rsvp",
    ]) assert(html.includes(`data-section="${type}"`), type);
    for (const item of [
      "Mira", "Exchange of vows", "The Garden House", "Save the date",
      "event-ceremony", "event-reception", "guest_phone", "food_preference",
    ]) assert(html.includes(item), item);
    assert.doesNotMatch(html, /script\.google\.com|Judah|Deborah|City Harvest/);
  }
  if (demo === "storybook-preview") {
    for (const item of [
      "Play intro",
      "Gallery",
      "Get directions",
      "Add to calendar",
      "Travel &amp; stay",
      "FAQ",
    ])
      assert(html.includes(item), item);
    for (const type of ["mp4", "webm"]) {
      const video = await fetch(
        "http://web:3000/themes/storybook-opening." + type,
        { headers: { Range: "bytes=0-99" } },
      );
      assert.equal(video.status, 206);
      assert.equal(video.headers.get("content-type"), "video/" + type);
    }
  }
}
const rosewaterCard = home.match(/<a\b[^>]*aria-label="Open Rosewater invitation"[^>]*>/);
assert(rosewaterCard, "Rosewater gallery invitation link");
assert(rosewaterCard[0].includes('href="/elaine-and-joel"'));
const rosewaterExample = await fetch("http://web:3000/elaine-and-joel");
assert.equal(rosewaterExample.status, 200);
const invitationHtml = await rosewaterExample.text();
assert(invitationHtml.includes("Elaine with Joel"));
assert(invitationHtml.includes("Open invitation"));
assert(invitationHtml.includes("Photographic"));
assert(invitationHtml.includes("Romans 11:36"));
assert(!invitationHtml.includes("/api/ivory-photo"));
console.log("PASS public wedding demos and portrait links");

const fixture = await root();
const owner = await login(env.DEMO_COUPLE_EMAIL, env.DEMO_COUPLE_PASSWORD);
const slug = "guest-" + randomBytes(5).toString("hex");
const sections = [
  { type: "hero" },
  {
    type: "story",
    story:
      "We met on a rainy evening in Kochi. One shared umbrella became a thousand walks together.",
  },
  { type: "events" },
  {
    type: "venue",
    venue: "The Garden House",
    address: "Fort Kochi, Kerala",
    map: "https://example.org",
  },
  { type: "travel", travel: "Private travel note" },
  {
    type: "faq",
    faq: [
      { question: "What should I wear?", answer: "Come in festive colours." },
    ],
  },
  { type: "rsvp", rsvp: "Please let us know by 10 January." },
].map((s) => ({ ...s, enabled: s.type !== "travel" }));
const wedding = await api("weddings/records", fixture, {
  title: "Maya & Arun",
  owner: owner.record.id,
  partner_one: "Maya",
  partner_two: "Arun",
  event_date: "2029-01-21 00:00:00.000Z",
  city: "Kochi",
  venue: "The Garden House",
  sections,
  slug,
  theme: "sage",
  revision: 1,
  status: "draft",
  published: false,
  expires_at: "",
});
const events = [];
for (const [position, title] of ["Wedding ceremony", "Reception"].entries()) {
  events.push(
    await api("wedding_events/records", fixture, {
      wedding: wedding.id,
      title,
      venue: "The Garden House",
      position,
      event_date: wedding.event_date,
      start_time: position ? "18:00" : "10:30",
    }),
  );
}
const path = "http://web:3000/w/" + slug;
const change = (data) =>
  api("weddings/records/" + wedding.id, fixture, data, "PATCH");
const get = (suffix = "") =>
  fetch(path + suffix, { headers: { "user-agent": "WhatsApp/2.24.1" } });
const reply = {
  guest_name: "Asha",
  guest_phone: "+91 98765 43210",
  guest_count: 2,
  attendance: "yes",
  event_answers: events.map((e, i) => ({ event_id: e.id, attending: i === 0 })),
  food_preference: "veg",
  message: "Best wishes",
  website: "",
};
const post = (overrides = {}, origin = env.NEXT_PUBLIC_APP_URL) =>
  fetch(path + "/rsvp", {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ ...reply, ...overrides }),
  });
console.log("Fixture", slug);
assert.equal((await get()).status, 404);
assert.equal((await get("/cover")).status, 404);
assert.equal((await post()).status, 404);
await change({ status: "published", published: true });
const res = await get();
assert.equal(res.status, 200);
const html = await res.text();
assert(html.includes('href="#rsvp"') && html.includes('id="rsvp"'));
assert(html.includes("Will you join us?"));
assert.match(html, /<html[^>]*lang="en"/);
assert.match(html, /property="og:title" content="Maya &amp; Arun/);
assert(
  html.includes(
    'property="og:image" content="' +
      env.NEXT_PUBLIC_APP_URL +
      "/w/" +
      slug +
      '/cover"',
  ),
);
assert.match(html, /property="og:description" content="[^"]*RSVP/);
assert(
  html.includes("invitation sage") &&
    html.includes("Wedding ceremony") &&
    html.includes("Reception"),
);
assert(
  !html.includes("Private travel note") && !html.includes(owner.record.email),
);
assert.equal((await get("/cover")).headers.get("content-type"), "image/jpeg");
const form = new FormData();
const photo = Buffer.from(
  "UklGRjIAAABXRUJQVlA4ICYAAABQAQCdASoEAAQAAUAmJaAABAAAAP71Jv//+k2f/0mz/+k2fHMAAA==",
  "base64",
);
form.set("cover", new Blob([photo], { type: "image/webp" }), "test.webp");
const upload = await fetch(
  env.POCKETBASE_URL + "/api/collections/weddings/records/" + wedding.id,
  {
    method: "PATCH",
    headers: { Authorization: fixture },
    body: form,
  },
);
assert.equal(upload.status, 200);
const cover = await get("/cover");
assert.equal(cover.status, 200);
assert.equal(cover.headers.get("content-type"), "image/jpeg");
assert((await cover.arrayBuffer()).byteLength < 2000);
console.log(
  "PASS private draft, server-rendered sections, theme, sharing metadata and cover",
);
assert.equal((await post({}, "https://untrusted.invalid")).status, 403);
for (const invalid of [
  { website: "bot" },
  { guest_name: " " },
  { guest_count: 21 },
  { guest_phone: "123" },
  { event_answers: [] },
  { event_answers: [reply.event_answers[0], reply.event_answers[0]] },
  { food_preference: "none" },
  { attendance: "no" },
  {
    event_answers: [
      reply.event_answers[0],
      { event_id: owner.record.id, attending: true },
    ],
  },
])
  assert.equal((await post(invalid)).status, 400);
const statuses = await Promise.all([
  post(),
  post({ guest_phone: "919876543210" }),
]);
assert.deepEqual(statuses.map((r) => r.status).sort(), [204, 409]);
const list =
  "rsvps/records?filter=" + encodeURIComponent('wedding="' + wedding.id + '"');
const saved = (await api(list, owner.token)).items;
assert.equal(saved.length, 1);
assert.deepEqual(saved[0].event_answers, reply.event_answers);
assert.equal(saved[0].food_preference, "veg");
assert.equal(saved[0].guest_count, 2);
assert.equal((await api(list)).items.length, 0);
assert.equal(
  (
    await post({
      attendance: "no",
      guest_count: 0,
      food_preference: "none",
      guest_phone: "12025550144",
      event_answers: events.map((e) => ({ event_id: e.id, attending: false })),
    })
  ).status,
  204,
);
console.log(
  "PASS guest submission, mixed answers, decline, concurrent duplicate rejection and private replies",
);
await change({ expires_at: "2001-01-01 00:00:00.000Z" });
const expired = await get();
assert.equal(expired.status, 410);
const ended = await expired.text();
assert(
  ended.includes("This invitation has ended") &&
    !ended.includes("guest_phone") &&
    !ended.includes("Maya"),
);
assert.equal((await get("/cover")).status, 404);
assert.equal((await post()).status, 410);
await change({
  expires_at: "",
  sections: sections.map((s) =>
    s.type === "rsvp" ? { ...s, enabled: false } : s,
  ),
});
const noRsvp = await get();
assert.equal(noRsvp.status, 200);
const readOnly = await noRsvp.text();
assert(!readOnly.includes("guest_phone"));
assert(!readOnly.includes('href="#rsvp"'));
assert(!readOnly.includes("Please let us know by 10 January."));
for (const tag of ['property="og:description"', 'name="description"']) {
  const description = readOnly.match(
    new RegExp(tag + ' content="([^"]+)"'),
  )?.[1];
  assert(description, "Missing " + tag);
  assert.doesNotMatch(description, /RSVP/i);
}
assert.equal((await post()).status, 404);
const summary = () => fetch("http://web:3000/api/weddings/" + slug);
for (const [kind, field] of [["hero", "event_date"], ["venue", "venue"], ["story", "description"], ["events", "events"]]) {
  await change({ sections: sections.map(section => ({ ...section, enabled: section.type !== kind })) });
  const response = await summary();
  assert.equal(response.status, 200);
  const payload = await response.json();
  for (const key of ["event_date", "venue", "description"])
    assert.equal(Object.hasOwn(payload.wedding, key), key !== field);
  assert.equal(payload.events.length, kind === "events" ? 0 : events.length);
}
await change({ sections: sections.map((s) => ({ ...s, enabled: false })) });
assert.equal((await summary()).status, 404);
const hidden = await get();
assert.equal(hidden.status, 404);
const missing = await hidden.text();
assert.match(missing, /Invitation not found/);
assert.doesNotMatch(missing, /Maya|guest_phone|og:image|Private travel note/);
assert.equal((await get("/cover")).status, 404);
assert.equal((await post()).status, 404);
for (const theme of [
  "rose",
  "sage",
  "blue",
  "moon",
  "lotus",
  "marigold",
  "marigold_glow",
  "lantern_lake",
  "lantern_castle",
  "temple",
  "church",
  "divine",
  "storybook",
  "rosewater",
]) {
  await change({ sections, theme, cover: "" });
  const decorated = await get();
  assert.equal(decorated.status, 200);
  const page = await decorated.text();
  const immersive = ["marigold_glow", "lantern_lake", "lantern_castle"].includes(theme);
  const classes = immersive ? "invitation immersive" : "invitation";
  assert(page.includes(`class="${classes} ${theme}`), theme);
  if (immersive) assert.match(page, /class="rsvp-sheet"/);
  if (theme === "lantern_lake" || theme === "lantern_castle") {
    const scene = theme === "lantern_lake" ? "lake" : "castle";
    assert(page.includes(`/themes/lantern/${scene}.html?`));
  } else if (!["rose", "sage", "blue"].includes(theme)) {
    const artwork =
      theme === "storybook"
        ? "storybook.svg"
        : (theme === "church" ? "chapel-morning" : theme) + ".webp";
    assert(page.includes("/themes/" + artwork), theme);
  }
  if (theme === "rosewater") {
    assert.match(page, /class="rw-hero"/);
    assert.match(page, /Maya/);
    assert.match(page, /Arun/);
    assert.match(page, /21 January 2029/);
    assert.match(page, /id="rsvp"/);
    assert.doesNotMatch(page, /Noel|Mira|Private travel note|Personalise/);
    const customised = sections.map((s) => {
      if (s.type === "hero") return {
        ...s, captions: ["Another theme only"], rosewater: {
          verse: "Only in the opening", familyOne: "The flower family",
        },
      };
      if (s.type === "events")
        return { ...s, serviceOrder: "Arrival of friends\nProcessional" };
      return s;
    });
    await change({ sections: customised });
    const shown = await (await get()).text();
    assert.match(shown, /Only in the opening/);
    assert.match(shown, /The flower family/);
    assert.match(shown, /Arrival of friends/);
    assert.doesNotMatch(shown, /Another theme only/);
    await change({
      sections: customised.map((s) =>
        ["hero", "events"].includes(s.type) ? { ...s, enabled: false } : s,
      ),
    });
    const partial = await (await get()).text();
    assert.doesNotMatch(partial, /rw-hero|invite-env|Only in the opening|The flower family|Arrival of friends/);
    assert.match(partial, /id="rsvp"/);
    await change({
      sections: customised.map((s) =>
        s.type === "rsvp" ? { ...s, enabled: false } : s,
      ),
    });
    const disabled = await (await get()).text();
    assert.doesNotMatch(disabled, /invite-env|href="#rsvp"|guest_phone/);
    await change({ sections });
  }
  if (theme === "storybook") {
    assert(page.includes("Begin our story"));
    assert(page.includes("We met on a rainy evening"));
    assert.match(page, /Play intro/);
    assert.match(page, /Get directions/);
    assert.doesNotMatch(page, /A little blue boat|Lake Pichola|divine-pair/);
    await change({
      sections: sections.map((s) =>
        ["hero", "events"].includes(s.type) ? { ...s, enabled: false } : s,
      ),
    });
    const noOpening = await get();
    assert.equal(noOpening.status, 200);
    const partial = await noOpening.text();
    assert.doesNotMatch(partial, /Play intro|Add to calendar/);
    assert.match(partial, /id="rsvp"/);
    const moments = sections.map((s) =>
      s.type === "story"
        ? {
            ...s,
            story:
              "2018 | First meeting | Shared coffee\n2022 | Home | New keys",
          }
        : s,
    );
    await change({ sections: moments });
    const dated = await (await get()).text();
    assert.match(dated, /First meeting[\s\S]*Shared coffee[\s\S]*New keys/);
    await change({
      sections: moments.map((s) =>
        s.type === "story" ? { ...s, enabled: false } : s,
      ),
    });
    const noStory = await get();
    assert.equal(noStory.status, 200);
    assert.doesNotMatch(await noStory.text(), /Shared coffee|New keys/);
    await change({ sections });
  }
  for (const marker of ["chapel-rooms", "chapel-book", "Walk the aisle"]) {
    assert.equal(
      page.includes(marker),
      theme === "church" || (theme === "divine" && marker === "chapel-rooms"),
      marker,
    );
  }
  for (const marker of ["Enter the temple", "palm-leaf", "Ring temple bells"]) {
    assert.equal(page.includes(marker), theme === "divine", marker);
  }
  if (theme === "marigold_glow") {
    assert.match(page, /glow-hero/);
    assert.equal(page.match(/class="glow-stage"/g)?.length, 1);
    assert.match(page, /glow-stage[\s\S]*glow-hero[\s\S]*id="rsvp"/);
    assert.equal((await post({ guest_phone: "12025550176" })).status, 204);
    assert.match(page, /Open the golden seal/);
    // Full-screen theme: only the scene and the RSVP sheet are on the page.
    assert.doesNotMatch(page, /data-section="(story|events|venue|travel|faq|gallery)"/);
    assert.doesNotMatch(page, /Vikram|Nila|Palolem/);
    await change({
      sections: sections.map((s) =>
        s.type === "hero" ? { ...s, enabled: false } : s,
      ),
    });
    const partial = await (await get()).text();
    assert.doesNotMatch(partial, /glow-stage|glow-hero|Open the golden seal/);
    assert.match(partial, /id="rsvp"/);
    await change({ sections });
  }
  assert(!page.includes("Use sample details"));
  if (theme === "church" || theme === "divine") {
    const personal = sections.map((s) =>
      s.type === "hero"
        ? { ...s, captions: ["Sky message", "", "", "Personal verse"] }
        : s,
    );
    await change({ sections: personal });
    const custom = await (await get()).text();
    assert.match(custom, /Personal verse/);
    assert.match(custom, /Sky message/);
    await change({
      sections: personal.map((s) =>
        ["hero", "events"].includes(s.type) ? { ...s, enabled: false } : s,
      ),
    });
    const partial = await (await get()).text();
    assert.doesNotMatch(
      partial,
      /palm-leaf|Enter the temple|chapel-book|Walk the aisle|chapel-bell|Personal verse|Sky message/,
    );
    assert.match(partial, /id="rsvp"/);
    await change({ sections });
  }
  const card = await get("/cover");
  assert.equal(card.status, 200);
  assert.equal(card.headers.get("content-type"), "image/jpeg");
}
console.log("PASS all 14 invitation themes and share images");
await change({ sections, theme: "" });
for (const response of [await get(), await get("/cover"), await post()]) {
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("retry-after"), null);
}
await change({ sections: [null], theme: "sage" });
assert.equal((await get()).status, 404);
console.log("PASS malformed stored data returns not found without retrying");
await change({ sections, cover: "" });
assert.match(
  await (await get()).text(),
  /property="og:description" content="[^"]*RSVP/,
);
console.log(
  "PASS expiry, disabled RSVP metadata, hidden sections and restoration",
  slug,
);

// Older weddings still use the same guest form, even without builder sections.
const legacy = await api("weddings/records", fixture, {
  owner: owner.record.id,
  title: "Alia & Noah",
  slug: "legacy-" + slug,
  event_date: wedding.event_date,
  venue: wedding.venue,
  status: "published",
  published: true,
  expires_at: "",
});
const legacyEvents = [];
for (const [title, day, time] of [
  ["Farewell", "2029-01-22", "08:00"],
  ["Evening reception", "2029-01-21", "18:00"],
  ["Morning ceremony", "2029-01-21", "10:00"],
]) {
  legacyEvents.push(
    await api("wedding_events/records", fixture, {
      title,
      wedding: legacy.id,
      venue: wedding.venue,
      event_date: day + " 00:00:00.000Z",
      start_time: time,
    }),
  );
}
const url = "http://web:3000/w/" + legacy.slug;
const schedule = await (await fetch(url)).text();
for (const index of ["indexOf", "lastIndexOf"]) {
  const positions = legacyEvents.map((e) => schedule[index](e.title));
  assert(
    positions[2] >= 0 &&
      positions[2] < positions[1] &&
      positions[1] < positions[0],
  );
}
const simple = {
  guest_name: reply.guest_name,
  guest_phone: "12025550123",
  attendance: "yes",
  guest_count: 2,
};
await api(
  "rsvps/records",
  "",
  { ...simple, wedding: legacy.id },
  "POST",
  [400],
);
const send = (body) =>
  fetch(url + "/rsvp", {
    method: "POST",
    headers: {
      origin: env.NEXT_PUBLIC_APP_URL,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
assert.equal((await send(simple)).status, 400);
const complete = {
  ...reply,
  ...simple,
  event_answers: legacyEvents.map((e) => ({ event_id: e.id, attending: true })),
};
assert.equal((await send(complete)).status, 204);
assert.equal((await send(complete)).status, 409);
console.log(
  "PASS chronological older events and one validated guest submission path",
);
