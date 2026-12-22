// Save the wedding and reconcile its schedule under one write lock. Never
// accept an owner, publication flag or arbitrary record fields from a client.
routerAdd(
  "POST",
  "/api/wedconnect/drafts",
  (e) => {
    if (!e.auth.getBool("active") || e.auth.getString("role") !== "couple")
      return e.noContent(403);
    const input = JSON.parse(e.requestInfo().body.payload);
    const files = input.hasCover ? e.findUploadedFiles("cover") : [];
    if (
      !Array.isArray(input.events) ||
      input.events.length > 40 ||
      files.length > 1
    )
      return e.noContent(400);
    const result = {};
    let failure = 0;
    const reject = (status) => {
      failure = status;
      throw new Error("Draft rejected");
    };
    try {
      e.app.runInTransaction((tx) => {
        const owner = e.auth.id;
        const wedding = input.id
          ? tx.findRecordsByFilter(
              "weddings",
              "id = {:id} && owner = {:owner} && status != 'archived'",
              "",
              1,
              0,
              { id: input.id, owner },
            )[0]
          : new Record(tx.findCollectionByNameOrId("weddings"));
        if (!wedding) reject(404);
        if (input.key) {
          const previous = input.id
            ? wedding
            : tx.findRecordsByFilter(
                "weddings",
                "owner={:owner} && slug={:slug}",
                "",
                1,
                0,
                { owner, slug: input.slug },
              )[0];
          if (
            previous &&
            previous.getString("last_save") === input.key &&
            previous.getInt("revision") === input.revision + 1
          ) {
            result.id = previous.id;
            result.revision = input.revision + 1;
            result.cover = previous.getString("cover");
            result.gallery = previous.getStringSlice("gallery");
            result.published = previous.getBool("published");
            result.ids = tx
              .findRecordsByFilter(
                "wedding_events",
                "wedding={:id}",
                "position",
                0,
                0,
                { id: previous.id },
              )
              .map((row) => row.id);
            return;
          }
        }
        wedding.set("last_save", input.key || "");
        if (wedding.getInt("revision") !== input.revision) reject(409);
        if (
          tx.findRecordsByFilter(
            "weddings",
            "slug = {:slug} && id != {:id}",
            "",
            1,
            0,
            { slug: input.slug, id: input.id || "" },
          ).length
        )
          reject(422);

        const old = input.id
          ? tx.findRecordsByFilter(
              "wedding_events",
              "wedding = {:id}",
              "",
              0,
              0,
              { id: wedding.id },
            )
          : [];
        const remaining = new Map(old.map((r) => [r.id, r]));
        wedding.set("owner", owner);
        if (!input.id) wedding.set("status", "draft");
        if (input.id && typeof input.publish === "boolean") {
          if (input.publish && !wedding.getBool("published") && !e.auth.getBool("verified")) reject(403);
          wedding.set("status", input.publish ? "published" : "draft");
          wedding.set("published", input.publish);
        }
        if (input.addPhoto) {
          if (wedding.getStringSlice("gallery").length >= 10) reject(400);
          wedding.set("gallery+", files[0]);
        }
        if (input.deletePhoto) wedding.set("gallery-", [input.deletePhoto]);
        wedding.set("title", input.partner_one + " & " + input.partner_two);
        wedding.set("venue", input.venue || input.city);
        wedding.set("event_date", input.event_date + " 00:00:00.000Z");
        const expiry = require(`${__hooks}/expiry.js`);
        wedding.set("expires_at", expiry(input.expires_at));
        wedding.set("revision", input.revision + 1);
        for (const key of [
          "partner_one",
          "partner_two",
          "city",
          "slug",
          "theme",
          "sections",
        ])
          wedding.set(key, input[key]);
        if (files.length && !input.addPhoto) wedding.set("cover", files[0]);
        else if (input.removeCover) wedding.set("cover", "");
        tx.save(wedding);

        const collection = tx.findCollectionByNameOrId("wedding_events");
        result.ids = input.events.map((data, index) => {
          const row = data.id ? remaining.get(data.id) : new Record(collection);
          if (!row) reject(400);
          remaining.delete(row.id);
          row.set("wedding", wedding.id);
          row.set("position", index);
          row.set("event_date", data.event_date + " 00:00:00.000Z");
          for (const key of ["title", "start_time", "venue"])
            row.set(key, data[key]);
          tx.save(row);
          return row.id;
        });
        for (const row of remaining.values()) tx.delete(row);
        result.id = wedding.id;
        result.gallery = wedding.getStringSlice("gallery");
        result.published = wedding.getBool("published");
        result.revision = wedding.getInt("revision");
        result.cover = wedding.getString("cover");
      });
    } catch (err) {
      if (failure) return e.noContent(failure);
      throw err;
    }
    return e.json(200, result);
  },
  $apis.requireAuth("users"),
  $apis.bodyLimit(6 * 1024 * 1024),
);
