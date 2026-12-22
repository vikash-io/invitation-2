import assert from "node:assert/strict";
export const env = process.env;
export const base = env.POCKETBASE_URL + "/api/collections/";
export async function api(
  path,
  token = "",
  body,
  method = body ? "POST" : "GET",
  expected = [200, 204],
) {
  const res = await fetch(base + path, {
    method,
    headers: { Authorization: token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const value = await res.json().catch(() => null);
  assert(
    expected.includes(res.status),
    method +
      " " +
      path.split("?")[0] +
      " returned " +
      res.status +
      " " +
      (value?.message || "") +
      " " +
      Object.keys(value?.data || {}).join(","),
  );
  return value;
}
export const login = (identity, password, collection = "users") =>
  api(collection + "/auth-with-password", "", { identity, password });
export const root = async () =>
  (
    await login(
      env.PB_SUPERUSER_EMAIL.trim().toLowerCase(),
      env.PB_SUPERUSER_PASSWORD,
      "_superusers",
    )
  ).token;
