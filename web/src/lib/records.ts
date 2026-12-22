import { pb, type Session } from "./auth";
export async function records<T>(
  auth: Session,
  name: string,
  fields: string,
  filter = "",
  sort = "id",
) {
  const rows: T[] = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({
      fields,
      filter,
      sort,
      page: String(page),
      perPage: "500",
    });
    const res = await pb(name + "/records?" + query, undefined, auth.token);
    if (!res.ok) throw Error("Unable to load " + name);
    const { items, totalPages } = await res.json();
    rows.push(...items);
    if (page >= totalPages) return rows;
  }
}
