import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { api, env, root } from "./api.mjs";

assert(/^wedtests[0-9]*$/.test(env.TEST_PROJECT), "Use the isolated test stack");
const token = await root();
const demo = async () => {
  const { items } = await api('weddings/records?filter=slug%3D%22demo-wedding%22', token);
  assert.equal(items.length, 1);
  return items[0];
};
const before = await demo();
assert.equal(before.expires_at, "");
// Simulate an account created by a previous version of the seed.
const email = "Admin" + randomBytes(6).toString("hex") + "@example.test";
const password = randomBytes(24).toString("hex");
const existing = await api("users/records", token, {
  email, password, passwordConfirm: password, name: "Test admin",
  phone: "12025550109", active: true, role: "super_user",
});
assert.equal(existing.email, email);
env.SUPER_USER_EMAIL = email.toLowerCase();
env.SUPER_USER_PASSWORD = password;
await import("./seed.mjs");
assert.equal((await demo()).id, before.id);
assert.equal((await api("users/records/" + existing.id, token)).email, email);
console.log("PASS mixed-case seed account reuse and non-expiring demo");
