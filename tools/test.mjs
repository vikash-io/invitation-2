import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { api, login, root, env } from "./api.mjs";

assert(
  /^wedtests[0-9]*$/.test(env.TEST_PROJECT),
  "Use the isolated test Compose project",
);
const suffix = randomBytes(6).toString("hex");
const password = randomBytes(24).toString("hex");
const pbRoot = await root();
const admin = (await login(env.SUPER_USER_EMAIL, env.SUPER_USER_PASSWORD))
  .token;
const account = (name) => ({
  name,
  email: name + suffix + "@example.test",
  phone: "12025550101",
  password,
  passwordConfirm: password,
  role: "couple",
  active: true,
});
const a = account("alpha"),
  b = account("beta");
const deny = (path, token = "", body, method) =>
  api(path, token, body, method, [400, 401, 403, 404]);
const users = "users/records",
  weddings = "weddings/records",
  events = "wedding_events/records",
  replies = "rsvps/records";
const patch = (path, t, data) => api(path, t, data, "PATCH");
const blocked = (path, t, data) => deny(path, t, data, "PATCH");
const viewer = async (path, t) => (await api(path, t)).items;
const guest = "";
await deny(users, guest, { ...a, role: "super_user" });
await deny(users, guest, { ...a, role: "other" });
await deny(users, guest, { ...a, verified: true });
await deny(users, guest, { ...a, emailVisibility: true });
const A = await api(users, guest, a),
  B = await api(users, guest, b);
const ta = (await login(a.email, password)).token,
  tb = (await login(b.email, password)).token;
await deny("users/auth-with-password", guest, {
  identity: a.email,
  password: "invalid",
});
await blocked(users + "/" + A.id, ta, { role: "super_user" });
await blocked(users + "/" + A.id, ta, { active: false });
await deny(users + "/" + B.id, ta);
assert.deepEqual(
  (await viewer(users, ta)).map((x) => x.id),
  [A.id],
);
assert.equal((await viewer(users, guest)).length, 0);
console.log("PASS signup, credentials, private accounts and role restrictions");

const common = {
  title: "Test",
  event_date: "2096-02-29 12:00:00.000Z",
  venue: "Garden",
};
const wedding = {
  ...common,
  owner: A.id,
  slug: "a-" + suffix,
  status: "draft",
  published: false,
};
await deny(weddings, ta, { ...wedding, owner: B.id });
await deny(weddings, guest, wedding);
await deny(weddings, ta, { ...wedding, published: true });
await deny(weddings, ta, wedding);
const wa = await api(weddings, pbRoot, wedding);
assert.equal(wa.expires_at, "2096-02-29 18:30:00.000Z");
await deny(weddings, ta, wedding);
const wb = await api(weddings, pbRoot, {
  ...wedding,
  owner: B.id,
  slug: "b-" + suffix,
  expires_at: "",
});
assert.equal(wb.expires_at, "");
const one = weddings + "/" + wa.id,
  two = weddings + "/" + wb.id;
await api(one, ta);
await blocked(one, ta, { title: "Our day" });
await deny(two, ta);
await blocked(two, ta, { title: "Wrong" });
await deny(two, ta, undefined, "DELETE");
// No children yet, so a denial cannot be caused by required relations.
await deny(one, ta, undefined, "DELETE");
const disposable = await api(weddings, pbRoot, {
  ...wedding,
  slug: "remove-" + suffix,
});
const child = await api(events, pbRoot, {
  ...common,
  start_time: "09:00",
  wedding: disposable.id,
});
await api(events + "/" + child.id, admin, undefined, "DELETE");
await api(weddings + "/" + disposable.id, admin, undefined, "DELETE");
await blocked(one, ta, { owner: B.id });
await blocked(users + "/" + A.id, admin, { role: "super_user" });
await deny(one);
const event = { ...common, start_time: "10:30", wedding: wa.id };
await deny(events, tb, event);
const ev = events + "/" + (await api(events, pbRoot, event)).id;
await deny(ev);
await blocked(ev, ta, { wedding: wb.id });
await blocked(ev, tb, { title: "Wrong" });
await deny(ev, tb);
await deny(ev, tb, undefined, "DELETE");
await deny(ev, ta, undefined, "DELETE");
await blocked(ev, ta, { start_time: "11:30" });
const reply = {
  wedding: wa.id,
  guest_name: "Guest",
  guest_phone: "12025550103",
  food_preference: "veg",
  event_answers: [{ event_id: ev.split("/").pop(), attending: true }],
  attendance: "yes",
  guest_count: 2,
};
await deny(replies, guest, reply);
await patch(one, pbRoot, { published: true, status: "published" });
assert.equal((await api(one)).owner, undefined);
await api(ev);
await deny(one, tb);
await deny(ev, tb);
await deny(replies, guest, { ...reply, guest_count: 100 });
await deny(replies, tb, reply);
const directReply = { ...reply, guest_phone: "12025550104" };
const ra = replies + "/" + (await api(replies, guest, directReply)).id;
const rb =
  replies + "/" + (await api(replies, tb, { ...reply, wedding: wb.id })).id;
await api(ra, ta);
await patch(ra, ta, { guest_count: 3 });
assert.deepEqual(
  (await viewer(replies, ta)).map((r) => r.id),
  [ra.split("/").pop()],
);
await deny(rb, ta);
await blocked(ra, ta, { wedding: wb.id });
await blocked(rb, ta, { message: "Wrong" });
await deny(ra);
await deny(rb, ta, undefined, "DELETE");
assert.equal((await viewer(replies, guest)).length, 0);
await blocked(ra, guest, { guest_count: 3 });
await deny(ra, guest, undefined, "DELETE");
for (const path of [one, two, ev, ra, rb, users + "/" + A.id])
  await api(path, admin);
console.log(
  "PASS wedding, event and RSVP ownership, publication, guest and administrator rules",
);

async function web(path, cookie = "", body, method = body ? "POST" : "GET") {
  return fetch("http://web:3000" + path, {
    method,
    redirect: "manual",
    headers: {
      cookie,
      origin: env.NEXT_PUBLIC_APP_URL,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

// Credentials must travel in the POST body even before browser JavaScript loads.
for (const action of ["login", "signup", "forgot-password", "reset"]) {
  const response = await web("/" + action);
  assert.equal(response.status, 200);
  const html = await response.text();
  const form = html.match(/<form\b[^>]*>/i)?.[0] || "";
  assert.match(form, /\bmethod="post"/i);
  assert.ok(form.includes('action="/api/auth/' + action + '"'));
}

const signIn = async (email, pw, next) => {
  const res = await web("/api/auth/login", "", { email, password: pw });
  assert.equal((await res.json()).next, next);
  assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(res.headers.get("set-cookie"), /Max-Age=3600/i);
  return res.headers.get("set-cookie").split(";")[0];
};
const route = async (path, cookie, to) => {
  const r = await web(path, cookie);
  if (!to) return assert.equal(r.status, 200, path);
  assert([307, 308].includes(r.status), path + " " + r.status);
  assert.equal(new URL(r.headers.get("location"), "http://web").pathname, to);
};
assert.equal(
  (await web("/api/auth/login", "", { email: "admin@localhost", password }))
    .status,
  400,
);
const ca = await signIn(a.email.toUpperCase(), password, "/dashboard");
const { name, email, passwordConfirm } = account("signup");
assert.equal(
  (
    await web("/api/auth/signup", "", {
      name,
      email,
      phone: "+91 (98765) 432-10",
      password,
      passwordConfirm,
    })
  ).status,
  200,
);
const signedUp = (await login(email, password)).record;
assert.equal(signedUp.role, "couple");
assert.equal(signedUp.phone, "+919876543210");
assert.equal((await web("/api/auth/signup", "", {
  name, email, password, passwordConfirm, phone: "call 9876543210",
})).status, 400);
assert.equal(
  (
    await fetch("http://web:3000/api/auth/logout", {
      method: "POST",
      headers: {
        cookie: ca,
        origin: "https://untrusted.invalid",
        "content-type": "application/json",
      },
      body: "{}",
    })
  ).status,
  403,
);
const cs = await signIn(
  env.SUPER_USER_EMAIL,
  env.SUPER_USER_PASSWORD,
  "/admin",
);
await route("/admin", ca, "/dashboard");
await route("/admin/settings", ca, "/dashboard");
await route("/dashboard", cs, "/admin");
await route("/dashboard", ca);
await route("/admin", cs);
await route("/dashboard/private", "", "/login");
await route("/admin", "", "/login");
assert.equal(
  (await web("/api/auth/signup", "", { ...a, role: "super_user" })).status,
  400,
);
const loggedOut = await web("/api/auth/logout", ca, {});
assert.equal(loggedOut.status, 200);
assert.match(loggedOut.headers.get("set-cookie"), /wed_session=;/);
await route("/dashboard", ca, "/login");
await deny("users/auth-refresh", ta, {});
await route("/admin", cs);
const activeCookie = await signIn(a.email, password, "/dashboard");
await route("/dashboard", activeCookie);
const publicPath = "/api/weddings/" + wa.slug;
assert.equal(
  (await web("/api/weddings/missing-" + suffix, "", {})).status,
  405,
);
assert.equal((await web(publicPath, "", {})).status, 405);
const publicSite = await web(publicPath);
assert.equal(publicSite.status, 200);
const published = await publicSite.json();
assert.equal(published.wedding.owner, undefined);
assert.equal(published.events.length, 1);
assert.equal((await web("/api/weddings/" + wb.slug)).status, 404);
// The wedding API is read-only. All invitations use the per-event form.
assert.equal((await web(publicPath, "", reply)).status, 405);
const { wedding: weddingId, ...details } = reply;
const rsvpPath = "/w/" + wa.slug + "/rsvp";
const guestBody = { ...details, message: "", website: "" };
assert.equal((await web(rsvpPath, "", guestBody)).status, 204);
assert.equal((await web(rsvpPath, "", guestBody)).status, 409);
const owner = (await login(a.email, password)).token;
const past = "2000-01-01 00:00:00.000Z";
await patch(one, pbRoot, { expires_at: past });
assert.equal((await web(publicPath, "", {})).status, 405);
for (const path of [one, ev]) {
  await deny(path);
  const [collection, id] = path.split("/records/");
  const filter = encodeURIComponent('id="' + id + '"');
  assert.deepEqual(
    await viewer(collection + "/records?filter=" + filter, guest),
    [],
  );
  await api(path, owner);
  await api(path, admin);
  await deny(path, tb);
}
await patch(one, pbRoot, { title: "Still editable" });
// Use fresh guests for each scenario. Retry their blocked submissions after
// reopening so a duplicate phone cannot masquerade as an expiry denial.
for (const [expires_at, apiPhone, webPhone] of [
  [wa.expires_at, "12025550105", "12025550106"],
  ["", "12025550107", "12025550108"],
]) {
  const apiReply = { ...reply, guest_phone: apiPhone };
  const webReply = { ...guestBody, guest_phone: webPhone };
  await deny(replies, guest, apiReply);
  assert.equal((await web(publicPath)).status, 404);
  assert.equal((await web(rsvpPath, "", webReply)).status, 410);
  await patch(one, pbRoot, { expires_at });
  await api(one);
  await api(ev);
  await api(replies, guest, apiReply);
  assert.equal((await web(publicPath)).status, 200);
  assert.equal((await web(rsvpPath, "", webReply)).status, 204);
  await patch(one, pbRoot, { expires_at: past });
}
console.log(
  "PASS deletion restrictions, guest expiry, owner access, extension and clearing",
);
const access = (cookie, active) =>
  web("/api/admin", cookie, { id: A.id, active });
assert.equal((await access("", false)).status, 403);
assert.equal((await access(activeCookie, false)).status, 403);
assert.equal((await api(users + "/" + A.id, admin)).email, a.email);
assert.equal((await access(cs, false)).status, 204);
assert.equal(
  (await web("/api/auth/login", "", { email: a.email, password })).status,
  401,
);
await deny("users/auth-with-password", guest, { identity: a.email, password });
await deny("users/auth-refresh", ta, {});
await deny(two, ta);
await route("/dashboard", activeCookie, "/login");
assert.equal((await access(cs, true)).status, 204);
await route("/dashboard", activeCookie, "/login");
await deny("users/auth-refresh", ta, {});
const short = await api("users/impersonate/" + B.id, pbRoot, { duration: 1 });
await wait(2100);
await deny("users/auth-refresh", short.token, {});
await route("/dashboard", "wed_session=" + short.token, "/login");
console.log(
  "PASS public endpoints, role redirects, logout, disabled accounts and expired session",
);

const forgot = (email) =>
  web("/api/auth/forgot-password", "", { email }).then((r) => r.json());
assert.deepEqual(
  await forgot(a.email),
  await forgot("missing" + suffix + "@example.test"),
);
let html;
for (let i = 0; i < 30 && !html; i++) {
  await wait(100);
  html = await readFile("/mail/" + A.id, "utf8").catch(() => null);
}
assert(
  html?.includes(env.NEXT_PUBLIC_APP_URL + "/reset#token="),
  "Reset email missing",
);
const token = html.match(/#token=([^"]+)/)[1];
const nextPassword = randomBytes(20).toString("hex");
const reset = () =>
  web("/api/auth/reset", "", {
    token,
    password: nextPassword,
    passwordConfirm: nextPassword,
  });
assert.equal((await reset()).status, 200);
assert.equal((await reset()).status, 400);
await login(a.email, nextPassword);
await deny("users/auth-with-password", guest, { identity: a.email, password });
console.log(
  "PASS reset email, token redemption, replay rejection and password replacement",
);

// The same address has one reset-email budget across both form encodings.
const endpoint = "/api/auth/forgot-password";
const testAddress = "request-limit-" + suffix + "@example.test";
for (let i = 0; i < 3; i++)
  assert.equal((await web(endpoint, "", { email: testAddress })).status, 200);
const limited = await fetch("http://web:3000" + endpoint, {
  method: "POST",
  headers: { origin: env.NEXT_PUBLIC_APP_URL },
  body: new URLSearchParams({ email: testAddress.toUpperCase() }),
});
assert.equal(limited.status, 429);
assert(Number(limited.headers.get("retry-after")) > 0);
console.log("PASS reset-email throttling across native and JSON forms");
