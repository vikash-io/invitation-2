// Run only with the isolated project's PocketBase service stopped.
import assert from "node:assert/strict";

const { TEST_PROJECT, NEXT_PUBLIC_APP_URL } = process.env;
assert(/^wedtests[0-9]*$/.test(TEST_PROJECT), "Use the isolated test project");
const path = "http://web:3000/w/demo-wedding";
const page = await fetch(path);
assert.equal(page.status, 503);
assert.equal(page.headers.get("retry-after"), "60");
assert.match(page.headers.get("cache-control") ?? "", /no-store/);
const html = await page.text();
assert.match(html, /Invitation temporarily unavailable/);
assert.doesNotMatch(html, /guest_phone|og:image|Invitation not found|Maya/);
assert.equal((await fetch(path + "/cover")).status, 503);
const response = await fetch(path + "/rsvp", {
  method: "POST",
  headers: { origin: NEXT_PUBLIC_APP_URL, "content-type": "application/json" },
  body: JSON.stringify({
    guest_name: "Test",
    guest_phone: "12025550125",
    attendance: "yes",
    event_answers: [],
    guest_count: 1,
    food_preference: "veg",
    message: "",
    website: "",
  }),
});
assert.equal(response.status, 503);
console.log("PASS outage page, retry headers, cover and RSVP return 503");
