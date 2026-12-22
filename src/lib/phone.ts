// The same pattern works in a native HTML form and on the server.
export const phonePattern = String.raw` *\+?(?:(?: |\(|\)|-)*[0-9]){7,15}(?: |\(|\)|-)*`;
const valid = new RegExp("^(?:" + phonePattern + ")$");

export function normalizePhone(value: unknown) {
  if (typeof value !== "string") return null;
  const phone = value.trim();
  return valid.test(phone) ? phone.replace(/[ ()-]/g, "") : null;
}
