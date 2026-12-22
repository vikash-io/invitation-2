import { api, env, login, root } from "./api.mjs";
import { normalizeEmail } from "../web/src/lib/email.ts";
const token = await root();
async function account(prefix, role) {
  const [rawEmail, password, name, phone] = [
    "EMAIL",
    "PASSWORD",
    "NAME",
    "PHONE",
  ].map((key) => env[prefix + "_" + key]);
  const email = normalizeEmail(rawEmail);
  if (!email || !password || !name || !phone)
    throw Error("Check " + prefix + " settings");
  const filter = encodeURIComponent('email:lower = "' + email + '"');
  const existing = (await api("users/records?filter=" + filter, token))
    .items[0];
  if (!existing)
    return api("users/records", token, {
      email,
      password,
      passwordConfirm: password,
      name,
      phone,
      role,
      active: true,
    });
  if (existing.role !== role || !existing.active)
    throw Error("Refusing to change existing " + prefix + " account");
  await login(existing.email, password);
  return existing;
}
await account("SUPER_USER", "super_user");
const couple = await account("DEMO_COUPLE", "couple");
const slug = "demo-wedding";
const found = (
  await api(
    "weddings/records?filter=" + encodeURIComponent('slug="' + slug + '"'),
    token,
  )
).items[0];
if (found && found.owner !== couple.id)
  throw Error("Demo slug belongs to another account");
if (!found)
  await api("weddings/records", token, {
    owner: couple.id,
    title: "Maya & Arun",
    slug,
    status: "published",
    published: true,
    event_date: "2028-01-22 12:00:00.000Z",
    expires_at: "",
    venue: "The Garden",
    description: "Join us for our wedding.",
  });
console.log("Seed accounts and demo wedding ready");
